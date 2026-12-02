import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildInterviewQuestions,
  DEFAULT_INTERVIEW_CONFIG,
  DEFAULT_REGIONS,
  getLanguageOption,
  SUPPORTED_LANGUAGES,
  type CallerProfile,
  type InterviewLanguageCode,
  type QuestionTemplate,
  type RegionLeader,
} from './questions.js';
import {
  generateFeedbackSummary,
  getGcpConfigInfo,
  synthesizeTeluguSpeech,
  transcribeTeluguAudio,
  translateText,
} from './gcp.js';
import {
  deleteFeedbackCard,
  getAudioClip,
  getInterviewConfig,
  getRegionLeaders,
  getStorageMode,
  listFeedbackCards,
  saveFeedbackCard,
  saveInterviewConfig,
  saveRegionLeaders,
  type AudioClipData,
  type FeedbackCardRecord,
  type StoredQAItem,
} from './storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const ADMIN_ACCESS_KEY = (process.env.ADMIN_ACCESS_KEY || 'pv-9482').trim();

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = (req.header('x-admin-token') || '').trim();
  if (token !== ADMIN_ACCESS_KEY) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}

app.use(cors());
app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'leader-feedback-voice-ai',
    gcp: getGcpConfigInfo(),
    storage: getStorageMode(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/admin/verify', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/admin/questions', async (_req, res) => {
  try {
    const [config, regions] = await Promise.all([
      getInterviewConfig(),
      getRegionLeaders(),
    ]);
    res.json({
      language: config.language,
      templates: config.templates,
      regions,
      supportedLanguages: SUPPORTED_LANGUAGES,
    });
  } catch (err) {
    console.error('Get questions error:', err);
    res.status(500).json({ error: 'Failed to load questions' });
  }
});

app.put('/api/admin/questions', requireAdmin, async (req, res) => {
  try {
    const incoming = req.body?.templates;
    const requestedLang = (req.body?.language || 'te-IN') as InterviewLanguageCode;
    const retranslateAll = Boolean(req.body?.retranslateAll);
    const langOpt = getLanguageOption(requestedLang);

    if (!Array.isArray(incoming) || incoming.length === 0) {
      res.status(400).json({ error: 'At least one question is required' });
      return;
    }

    const enriched: QuestionTemplate[] = [];
    for (let i = 0; i < incoming.length; i++) {
      const q = incoming[i] as Partial<QuestionTemplate>;
      let textLocal = (q.textTelugu || '').trim();
      let textEnglish = (q.textEnglish || '').trim();

      if (!textLocal && !textEnglish) continue;

      if (langOpt.shortCode === 'en') {
        const baseEn = textEnglish || (await translateText(textLocal, 'en'));
        textEnglish = baseEn;
        textLocal = baseEn;
      } else if (retranslateAll && textEnglish) {
        textLocal = await translateText(textEnglish, langOpt.shortCode, 'en');
      } else if (!textLocal && textEnglish) {
        textLocal = await translateText(textEnglish, langOpt.shortCode, 'en');
      } else if (!textEnglish && textLocal) {
        textEnglish = await translateText(textLocal, 'en', langOpt.shortCode);
      }

      let labelEnglish = (q.labelEnglish || '').trim();
      let labelLocal = (q.labelTelugu || '').trim();
      if (langOpt.shortCode === 'en') {
        labelEnglish = labelEnglish || labelLocal || `Question ${i + 1}`;
        labelLocal = labelEnglish;
      } else if (retranslateAll && labelEnglish) {
        labelLocal = await translateText(labelEnglish, langOpt.shortCode, 'en');
      } else if (!labelEnglish && labelLocal) {
        labelEnglish = await translateText(labelLocal, 'en', langOpt.shortCode);
      } else if (!labelLocal && labelEnglish) {
        labelLocal = await translateText(labelEnglish, langOpt.shortCode, 'en');
      }

      enriched.push({
        id: q.id?.trim() || `custom_${Date.now()}_${i}`,
        labelTelugu: labelLocal || `Question ${i + 1}`,
        labelEnglish: labelEnglish || `Question ${i + 1}`,
        textTelugu: textLocal,
        textEnglish,
      });
    }

    if (enriched.length === 0) {
      res.status(400).json({ error: 'Questions cannot be empty' });
      return;
    }

    const saved = await saveInterviewConfig({
      language: langOpt.code,
      templates: enriched,
    });
    res.json({ language: saved.language, templates: saved.templates });
  } catch (err) {
    console.error('Save questions error:', err);
    res.status(500).json({ error: 'Failed to save questions' });
  }
});

app.post('/api/admin/questions/reset', requireAdmin, async (_req, res) => {
  try {
    const saved = await saveInterviewConfig(DEFAULT_INTERVIEW_CONFIG);
    res.json({ language: saved.language, templates: saved.templates });
  } catch (err) {
    console.error('Reset questions error:', err);
    res.status(500).json({ error: 'Failed to reset questions' });
  }
});

app.put('/api/admin/regions', requireAdmin, async (req, res) => {
  try {
    const incoming = req.body?.regions;
    if (!Array.isArray(incoming) || incoming.length === 0) {
      res.status(400).json({ error: 'At least one region is required' });
      return;
    }

    const enriched: RegionLeader[] = [];
    for (let i = 0; i < incoming.length; i++) {
      const r = incoming[i] as Partial<RegionLeader>;
      const regionName = (r.regionName || '').trim();
      const leaderName = (r.leaderName || '').trim();
      if (!regionName || !leaderName) continue;

      const regionLocal =
        (r.regionLocal || '').trim() ||
        (await translateText(regionName, 'te', 'en'));
      const leaderLocal =
        (r.leaderLocal || '').trim() ||
        (await translateText(leaderName, 'te', 'en'));

      enriched.push({
        id: r.id?.trim() || `reg_${Date.now()}_${i}`,
        regionName,
        regionLocal,
        leaderName,
        leaderLocal,
        party: (r.party || 'YSRCP').trim(),
        gender: r.gender === 'female' ? 'female' : 'male',
      });
    }

    const saved = await saveRegionLeaders(
      enriched.length > 0 ? enriched : DEFAULT_REGIONS
    );
    res.json({ regions: saved });
  } catch (err) {
    console.error('Save regions error:', err);
    res.status(500).json({ error: 'Failed to save regions' });
  }
});

app.post('/api/questions', async (req, res) => {
  const rawProfile = (req.body?.profile || {}) as CallerProfile;
  const [config, regions] = await Promise.all([
    getInterviewConfig(),
    getRegionLeaders(),
  ]);

  let effectiveProfile = rawProfile;
  // If interview is in Telugu and citizen typed their name in English, transliterate so TTS speaks their name naturally in Telugu
  if (
    config.language === 'te-IN' &&
    rawProfile.name &&
    rawProfile.name.trim() &&
    !/[\u0C00-\u0C7F]/.test(rawProfile.name)
  ) {
    const teluguName = await translateText(rawProfile.name.trim(), 'te', 'en');
    effectiveProfile = { ...rawProfile, name: teluguName || rawProfile.name };
  }

  const payload = buildInterviewQuestions(effectiveProfile, config, regions);
  res.json(payload);
});

app.post('/api/tts', async (req, res) => {
  try {
    const { text, languageCode, provider, voiceGender, elevenLabsVoiceId } =
      req.body || {};
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'text is required' });
      return;
    }

    const elevenLabsApiKey = req.header('x-elevenlabs-key') || undefined;
    const { audio, providerUsed } = await synthesizeTeluguSpeech({
      text,
      languageCode: languageCode || 'te-IN',
      provider: provider === 'elevenlabs' ? 'elevenlabs' : 'google',
      voiceGender: voiceGender === 'male' ? 'male' : 'female',
      elevenLabsApiKey,
      elevenLabsVoiceId,
    });

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('X-TTS-Provider', providerUsed);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(audio);
  } catch (err) {
    console.error('TTS error:', err);
    res.status(503).json({
      error: 'Cloud TTS unavailable',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

app.post('/api/transcribe', async (req, res) => {
  try {
    const {
      audioBase64,
      mimeType,
      languageCode,
      questionId,
      questionTelugu,
      questionEnglish,
      fallbackTranscript,
    } = req.body || {};

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'audioBase64 is required' });
      return;
    }

    const result = await transcribeTeluguAudio({
      audioBase64,
      mimeType: mimeType || 'audio/webm',
      languageCode: languageCode || 'te-IN',
      questionId: questionId || 'general',
      questionTelugu: questionTelugu || '',
      questionEnglish: questionEnglish || '',
      fallbackTranscript,
    });

    res.json(result);
  } catch (err) {
    console.error('Transcribe error:', err);
    res.status(500).json({
      error: 'Transcription failed',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

interface IncomingQAItem {
  questionId: string;
  order: number;
  labelTelugu: string;
  labelEnglish: string;
  questionTelugu: string;
  questionEnglish: string;
  answerTelugu: string;
  answerEnglish: string;
  audioBase64?: string | null;
  mimeType?: string | null;
  audioDurationSec?: number;
  extractedName?: string | null;
  extractedArea?: string | null;
}

app.post('/api/feedback', async (req, res) => {
  try {
    const {
      profile,
      startedAt,
      endedAt,
      durationSec,
      qaItems,
      voiceProvider,
      languageCode,
    } = req.body as {
      profile: CallerProfile;
      startedAt: string;
      endedAt: string;
      durationSec: number;
      qaItems: IncomingQAItem[];
      voiceProvider?: string;
      languageCode?: InterviewLanguageCode;
    };

    if (!profile || !Array.isArray(qaItems) || qaItems.length === 0) {
      res.status(400).json({ error: 'profile and qaItems are required' });
      return;
    }

    const id = `fc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const summary = await generateFeedbackSummary({
      profile,
      languageCode: languageCode || 'te-IN',
      qaPairs: qaItems,
    });

    const audioClips = new Map<number, AudioClipData>();
    const storedQA: StoredQAItem[] = qaItems.map((item, idx) => {
      const hasAudio = Boolean(item.audioBase64 && item.audioBase64.length > 0);
      if (hasAudio && item.audioBase64) {
        audioClips.set(idx, {
          audioBase64: item.audioBase64,
          mimeType: item.mimeType || 'audio/webm',
        });
      }
      return {
        questionId: item.questionId,
        order: item.order ?? idx + 1,
        labelTelugu: item.labelTelugu,
        labelEnglish: item.labelEnglish,
        questionTelugu: item.questionTelugu,
        questionEnglish: item.questionEnglish,
        answerTelugu: item.answerTelugu,
        answerEnglish: item.answerEnglish,
        hasAudio,
        audioUrl: hasAudio ? `/api/feedback/${id}/audio/${idx}` : null,
        audioDurationSec: item.audioDurationSec || 0,
        mimeType: item.mimeType || null,
      };
    });

    const card: FeedbackCardRecord = {
      id,
      createdAt: new Date().toISOString(),
      startedAt: startedAt || new Date().toISOString(),
      endedAt: endedAt || new Date().toISOString(),
      durationSec: Math.max(1, Math.round(durationSec || 0)),
      profile,
      confirmedName: summary.confirmedName || profile.name,
      confirmedArea: summary.confirmedArea || profile.area,
      supportStatus: summary.supportStatus,
      performanceRating: summary.performanceRating,
      sentiment: summary.sentiment,
      summaryTelugu: summary.summaryTelugu,
      summaryEnglish: summary.summaryEnglish,
      keyTopics: summary.keyTopics,
      qaItems: storedQA,
      voiceProvider: voiceProvider || 'google',
    };

    const storageUsed = await saveFeedbackCard(card, audioClips);
    res.status(201).json({ card, storageUsed });
  } catch (err) {
    console.error('Feedback creation error:', err);
    res.status(500).json({
      error: 'Failed to generate feedback card',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

app.get('/api/feedback', requireAdmin, async (_req, res) => {
  try {
    const cards = await listFeedbackCards();
    res.json({ cards, storage: getStorageMode() });
  } catch (err) {
    console.error('List feedback error:', err);
    res.status(500).json({ error: 'Failed to load feedback cards' });
  }
});

app.get('/api/feedback/:id/audio/:index', async (req, res) => {
  try {
    const { id, index } = req.params;
    const idx = Number(index);
    if (!id || Number.isNaN(idx)) {
      res.status(400).json({ error: 'Invalid audio parameters' });
      return;
    }

    const clip = await getAudioClip(id, idx);
    if (!clip) {
      res.status(404).json({ error: 'Audio clip not found' });
      return;
    }

    const buffer = Buffer.from(clip.audioBase64, 'base64');
    const contentType = (clip.mimeType || 'audio/wav').split(';')[0];
    const total = buffer.length;
    const range = req.headers.range;

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    // Support HTTP 206 Partial Content Range requests (required by iPhone Safari <audio>)
    if (range) {
      const match = range.match(/bytes=(\d*)-(\d*)/);
      const start = match && match[1] ? parseInt(match[1], 10) : 0;
      const end =
        match && match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
      if (start >= total || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunk = buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', String(chunk.length));
      res.send(chunk);
      return;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', String(total));
    res.send(buffer);
  } catch (err) {
    console.error('Audio stream error:', err);
    res.status(500).json({ error: 'Failed to stream audio' });
  }
});

app.delete('/api/feedback/:id', requireAdmin, async (req, res) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    await deleteFeedbackCard(id);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete feedback error:', err);
    res.status(500).json({ error: 'Failed to delete feedback card' });
  }
});

// Serve built frontend in production
const distDir = path.resolve(__dirname, '../dist');
app.use(express.static(distDir));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`PrajaVoice Multi-Language AI Server listening on http://0.0.0.0:${PORT}`);
});
