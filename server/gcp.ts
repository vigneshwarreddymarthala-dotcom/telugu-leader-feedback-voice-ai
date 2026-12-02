import textToSpeech from '@google-cloud/text-to-speech';
import { GoogleGenAI } from '@google/genai';
import type { CallerProfile } from './questions.js';

const PROJECT_ID =
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.GCLOUD_PROJECT ||
  'telugu-promo-voice';
const VERTEX_LOCATION = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';

let ttsClient: textToSpeech.TextToSpeechClient | null = null;
const ttsCache = new Map<string, Buffer>();

function getTtsClient(): textToSpeech.TextToSpeechClient {
  if (!ttsClient) {
    ttsClient = new textToSpeech.TextToSpeechClient();
  }
  return ttsClient;
}

function getGenAIClient(location = VERTEX_LOCATION): GoogleGenAI {
  if (process.env.GEMINI_API_KEY) {
    return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return new GoogleGenAI({
    vertexai: true,
    project: PROJECT_ID,
    location,
  });
}

export interface TtsOptions {
  text: string;
  provider?: 'google' | 'elevenlabs';
  voiceGender?: 'female' | 'male';
  elevenLabsApiKey?: string;
  elevenLabsVoiceId?: string;
}

async function synthesizeWithElevenLabs(
  text: string,
  apiKey: string,
  voiceId = '21m00Tcm4TlvDq8ikWAM'
): Promise<Buffer> {
  const modelsToTry = ['eleven_v3', 'eleven_multilingual_v2'];
  let lastError: unknown;

  for (const modelId of modelsToTry) {
    try {
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'audio/mpeg',
          },
          body: JSON.stringify({
            text,
            model_id: modelId,
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.75,
            },
          }),
        }
      );

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`ElevenLabs ${modelId} failed (${response.status}): ${errBody}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError;
}

async function synthesizeWithGoogleCloud(
  text: string,
  voiceGender: 'female' | 'male' = 'female'
): Promise<Buffer> {
  const client = getTtsClient();
  const candidates =
    voiceGender === 'male'
      ? ['te-IN-Chirp3-HD-Charon', 'te-IN-Standard-B', 'te-IN-Standard-D']
      : ['te-IN-Chirp3-HD-Aoede', 'te-IN-Standard-A', 'te-IN-Standard-C'];

  let lastError: unknown;

  for (const voiceName of candidates) {
    try {
      const [response] = await client.synthesizeSpeech({
        input: { text },
        voice: {
          languageCode: 'te-IN',
          name: voiceName,
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: voiceName.includes('Chirp3') ? 1.0 : 0.98,
        },
      });

      if (response.audioContent) {
        return Buffer.isBuffer(response.audioContent)
          ? response.audioContent
          : Buffer.from(response.audioContent as Uint8Array);
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Google Cloud TTS failed for all Telugu voices');
}

export async function synthesizeTeluguSpeech(options: TtsOptions): Promise<{
  audio: Buffer;
  providerUsed: 'google' | 'elevenlabs';
}> {
  const cleanText = options.text.trim();
  const elevenKey =
    options.elevenLabsApiKey?.trim() || process.env.ELEVENLABS_API_KEY?.trim();
  const useElevenLabs = options.provider === 'elevenlabs' && Boolean(elevenKey);
  const voiceKey = useElevenLabs
    ? `el:${options.elevenLabsVoiceId || 'default'}`
    : `gc:${options.voiceGender || 'female'}`;
  const cacheKey = `${voiceKey}:${cleanText}`;

  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return {
      audio: cached,
      providerUsed: useElevenLabs ? 'elevenlabs' : 'google',
    };
  }

  let audio: Buffer;
  let providerUsed: 'google' | 'elevenlabs' = 'google';

  if (useElevenLabs && elevenKey) {
    try {
      audio = await synthesizeWithElevenLabs(
        cleanText,
        elevenKey,
        options.elevenLabsVoiceId || '21m00Tcm4TlvDq8ikWAM'
      );
      providerUsed = 'elevenlabs';
    } catch (err) {
      console.warn('ElevenLabs TTS failed, falling back to Google Cloud TTS:', err);
      audio = await synthesizeWithGoogleCloud(cleanText, options.voiceGender);
      providerUsed = 'google';
    }
  } else {
    audio = await synthesizeWithGoogleCloud(cleanText, options.voiceGender);
    providerUsed = 'google';
  }

  if (ttsCache.size > 100) {
    const firstKey = ttsCache.keys().next().value;
    if (firstKey) ttsCache.delete(firstKey);
  }
  ttsCache.set(cacheKey, audio);

  return { audio, providerUsed };
}

function normalizeAudioMimeType(mimeType: string): string {
  const base = (mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
  if (
    base === 'audio/webm' ||
    base === 'audio/mp4' ||
    base === 'audio/mpeg' ||
    base === 'audio/mp3' ||
    base === 'audio/wav' ||
    base === 'audio/ogg' ||
    base === 'audio/aac' ||
    base === 'audio/flac'
  ) {
    return base;
  }
  return 'audio/webm';
}

function parseJsonResponse<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export interface TranscriptionResult {
  answerTelugu: string;
  answerEnglish: string;
  heardSpeech: boolean;
  extractedName: string | null;
  extractedArea: string | null;
}

export async function transcribeTeluguAudio(params: {
  audioBase64: string;
  mimeType: string;
  questionId: string;
  questionTelugu: string;
  questionEnglish: string;
  fallbackTranscript?: string;
}): Promise<TranscriptionResult> {
  const prompt = `You are a Telugu civic feedback call transcription assistant.
Listen carefully to the user's spoken audio answer to this question:
- Question (Telugu): ${params.questionTelugu}
- Question (English): ${params.questionEnglish}

The speaker is usually speaking Telugu (possibly mixed with English words like "good", "support", "roads", "water", "MLA", "corporator", etc.).
Return ONLY valid JSON with these exact keys:
{
  "answerTelugu": "Accurate verbatim transcription in Telugu script. If silent or unintelligible, write 'సమాధానం స్పష్టంగా వినిపించలేదు'",
  "answerEnglish": "Clear natural English translation of what the person said. If silent or unintelligible, write 'No clear speech detected'",
  "heardSpeech": true or false,
  "extractedName": "If the speaker stated their own name, return it, otherwise null",
  "extractedArea": "If the speaker stated their area/ward/village/constituency, return it, otherwise null"
}`;

  const locations = [VERTEX_LOCATION, 'global'];
  const normalizedMime = normalizeAudioMimeType(params.mimeType);

  for (const loc of locations) {
    try {
      const ai = getGenAIClient(loc);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: normalizedMime,
                  data: params.audioBase64,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });

      const text = response.text?.trim();
      if (text) {
        const parsed = parseJsonResponse<TranscriptionResult>(text);
        return {
          answerTelugu: parsed.answerTelugu || 'సమాధానం నమోదైంది',
          answerEnglish: parsed.answerEnglish || 'Response recorded',
          heardSpeech: parsed.heardSpeech !== false,
          extractedName: parsed.extractedName || null,
          extractedArea: parsed.extractedArea || null,
        };
      }
    } catch (err) {
      console.warn(`Vertex AI transcribe failed on location ${loc}:`, err);
    }
  }

  // Graceful fallback when running locally without GCP credentials
  if (params.fallbackTranscript && params.fallbackTranscript.trim().length > 0) {
    return {
      answerTelugu: params.fallbackTranscript.trim(),
      answerEnglish: params.fallbackTranscript.trim(),
      heardSpeech: true,
      extractedName: null,
      extractedArea: null,
    };
  }

  return {
    answerTelugu: 'ఆడియో రికార్డ్ చేయబడింది (ట్రాన్స్‌క్రిప్షన్ అందుబాటులో లేదు)',
    answerEnglish: 'Audio recorded (cloud transcription unavailable in offline mode)',
    heardSpeech: true,
    extractedName: null,
    extractedArea: null,
  };
}

export interface FeedbackSummaryResult {
  supportStatus: 'Supportive' | 'Not Supportive' | 'Mixed';
  performanceRating: 'Good' | 'Average' | 'Poor';
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  summaryTelugu: string;
  summaryEnglish: string;
  keyTopics: string[];
  confirmedName: string;
  confirmedArea: string;
}

export async function generateFeedbackSummary(params: {
  profile: CallerProfile;
  qaPairs: Array<{
    questionId: string;
    questionTelugu: string;
    questionEnglish: string;
    answerTelugu: string;
    answerEnglish: string;
    extractedName?: string | null;
    extractedArea?: string | null;
  }>;
}): Promise<FeedbackSummaryResult> {
  const transcriptText = params.qaPairs
    .map(
      (item, idx) =>
        `Q${idx + 1} (${item.questionEnglish}):\n  Telugu Answer: ${item.answerTelugu}\n  English Answer: ${item.answerEnglish}`
    )
    .join('\n\n');

  const prompt = `You are generating a structured citizen Feedback Card about a local political leader after a Telugu voice interview call.

Caller Profile on File:
- Name: ${params.profile.name}
- Area: ${params.profile.area}
- Local Leader: ${params.profile.leaderName}

Recorded Interview Q&A:
${transcriptText}

Analyze the answers and return ONLY valid JSON with these exact keys:
{
  "supportStatus": "Supportive" | "Not Supportive" | "Mixed",
  "performanceRating": "Good" | "Average" | "Poor",
  "sentiment": "Positive" | "Neutral" | "Negative",
  "summaryTelugu": "2-3 concise sentences summarizing the citizen's overall view of the local leader in natural Telugu.",
  "summaryEnglish": "2-3 concise sentences summarizing the citizen's overall view of the local leader in clear English.",
  "keyTopics": ["2 to 4 short English tags like 'Public Support', 'Road Work', 'Water Supply', 'Accessibility'"],
  "confirmedName": "Use the spoken name if caller gave a specific name, otherwise profile name '${params.profile.name}'",
  "confirmedArea": "Use the spoken area if caller gave one, otherwise profile area '${params.profile.area}'"
}`;

  const locations = [VERTEX_LOCATION, 'global'];

  for (const loc of locations) {
    try {
      const ai = getGenAIClient(loc);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const text = response.text?.trim();
      if (text) {
        const parsed = parseJsonResponse<FeedbackSummaryResult>(text);
        return {
          supportStatus:
            parsed.supportStatus === 'Supportive' ||
            parsed.supportStatus === 'Not Supportive' ||
            parsed.supportStatus === 'Mixed'
              ? parsed.supportStatus
              : 'Mixed',
          performanceRating:
            parsed.performanceRating === 'Good' ||
            parsed.performanceRating === 'Average' ||
            parsed.performanceRating === 'Poor'
              ? parsed.performanceRating
              : 'Average',
          sentiment:
            parsed.sentiment === 'Positive' ||
            parsed.sentiment === 'Neutral' ||
            parsed.sentiment === 'Negative'
              ? parsed.sentiment
              : 'Neutral',
          summaryTelugu:
            parsed.summaryTelugu ||
            `${params.profile.name} గారు ${params.profile.leaderName} గారిపై తమ అభిప్రాయాన్ని పంచుకున్నారు.`,
          summaryEnglish:
            parsed.summaryEnglish ||
            `${params.profile.name} shared feedback regarding local leader ${params.profile.leaderName}.`,
          keyTopics:
            Array.isArray(parsed.keyTopics) && parsed.keyTopics.length > 0
              ? parsed.keyTopics.slice(0, 5)
              : ['Local Leader Feedback'],
          confirmedName: parsed.confirmedName || params.profile.name,
          confirmedArea: parsed.confirmedArea || params.profile.area,
        };
      }
    } catch (err) {
      console.warn(`Vertex AI summary failed on location ${loc}:`, err);
    }
  }

  // Fallback summary if offline
  const firstSpokenName = params.qaPairs.find((q) => q.extractedName)?.extractedName;
  const firstSpokenArea = params.qaPairs.find((q) => q.extractedArea)?.extractedArea;
  return {
    supportStatus: 'Mixed',
    performanceRating: 'Average',
    sentiment: 'Neutral',
    summaryTelugu: `${firstSpokenName || params.profile.name} గారు ${params.profile.leaderName} గారి మద్దతు మరియు పనితీరుపై తమ వాయిస్ అభిప్రాయాన్ని నమోదు చేశారు.`,
    summaryEnglish: `${firstSpokenName || params.profile.name} recorded voice feedback regarding ${params.profile.leaderName}'s support and performance.`,
    keyTopics: ['Voice Feedback', 'Leader Performance', 'Citizen Support'],
    confirmedName: firstSpokenName || params.profile.name,
    confirmedArea: firstSpokenArea || params.profile.area,
  };
}

export function getGcpConfigInfo() {
  return {
    projectId: PROJECT_ID,
    location: VERTEX_LOCATION,
    elevenLabsEnvConfigured: Boolean(process.env.ELEVENLABS_API_KEY),
  };
}
