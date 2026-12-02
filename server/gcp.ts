import textToSpeech from '@google-cloud/text-to-speech';
import { GoogleAuth } from 'google-auth-library';
import {
  getLanguageOption,
  type CallerProfile,
  type InterviewLanguageCode,
} from './questions.js';

const PROJECT_ID =
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.GCLOUD_PROJECT ||
  'telugu-promo-voice';
const VERTEX_LOCATION = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';

let ttsClient: textToSpeech.TextToSpeechClient | null = null;
const ttsCache = new Map<string, Buffer>();
const googleAuth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform'],
});

async function getAccessToken(): Promise<string> {
  const client = await googleAuth.getClient();
  const tokenResponse = await client.getAccessToken();
  const token =
    typeof tokenResponse === 'string' ? tokenResponse : tokenResponse?.token;
  if (!token) throw new Error('Could not obtain Google Cloud access token');
  return token;
}

function getTtsClient(): textToSpeech.TextToSpeechClient {
  if (!ttsClient) {
    ttsClient = new textToSpeech.TextToSpeechClient();
  }
  return ttsClient;
}

export interface TtsOptions {
  text: string;
  languageCode?: InterviewLanguageCode;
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
  languageCode: InterviewLanguageCode = 'te-IN',
  voiceGender: 'female' | 'male' = 'female'
): Promise<Buffer> {
  const client = getTtsClient();
  const chirpVoice =
    voiceGender === 'male'
      ? `${languageCode}-Chirp3-HD-Charon`
      : `${languageCode}-Chirp3-HD-Aoede`;
  const stdVoice =
    voiceGender === 'male'
      ? `${languageCode}-Standard-B`
      : `${languageCode}-Standard-A`;

  const candidates = [chirpVoice, stdVoice, ''];
  let lastError: unknown;

  for (const voiceName of candidates) {
    try {
      const [response] = await client.synthesizeSpeech({
        input: { text },
        voice: {
          languageCode,
          ...(voiceName ? { name: voiceName } : {}),
          ssmlGender: voiceGender === 'male' ? 'MALE' : 'FEMALE',
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: voiceName.includes('Chirp3') ? 1.07 : 1.04,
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

  throw lastError || new Error(`Google Cloud TTS failed for ${languageCode}`);
}

export async function synthesizeTeluguSpeech(options: TtsOptions): Promise<{
  audio: Buffer;
  providerUsed: 'google' | 'elevenlabs';
}> {
  const cleanText = options.text.trim();
  const lang = options.languageCode || 'te-IN';
  const elevenKey =
    options.elevenLabsApiKey?.trim() || process.env.ELEVENLABS_API_KEY?.trim();
  const useElevenLabs = options.provider === 'elevenlabs' && Boolean(elevenKey);
  const voiceKey = useElevenLabs
    ? `el:${lang}:${options.elevenLabsVoiceId || 'default'}`
    : `gc:${lang}:${options.voiceGender || 'female'}`;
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
      audio = await synthesizeWithGoogleCloud(cleanText, lang, options.voiceGender);
      providerUsed = 'google';
    }
  } else {
    audio = await synthesizeWithGoogleCloud(cleanText, lang, options.voiceGender);
    providerUsed = 'google';
  }

  if (ttsCache.size > 120) {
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

/**
 * Translate text using Google Cloud Translation v2 API via ADC.
 * Preserves {name}, {leader}, and {area} placeholders cleanly.
 */
export async function translateText(
  text: string,
  target: 'en' | 'te' | 'hi' | 'ta' | 'kn',
  source?: 'en' | 'te' | 'hi' | 'ta' | 'kn'
): Promise<string> {
  if (!text.trim()) return text;
  if (source && source === target) return text;

  // Protect template variables from being mangled by translation
  const protectedText = text
    .replace(/\{name\}/gi, 'ZXNAMEZX')
    .replace(/\{leader\}/gi, 'ZXLEADERZX')
    .replace(/\{area\}/gi, 'ZXAREAZX');

  try {
    const token = await getAccessToken();
    const res = await fetch(
      'https://translation.googleapis.com/language/translate/v2',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-goog-user-project': PROJECT_ID,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: protectedText,
          target,
          ...(source ? { source } : {}),
          format: 'text',
        }),
      }
    );

    if (!res.ok) {
      const errTxt = await res.text();
      console.warn('Cloud Translate error:', res.status, errTxt.slice(0, 200));
      return text;
    }

    const data = (await res.json()) as {
      data?: { translations?: Array<{ translatedText?: string }> };
    };
    const translated = data.data?.translations?.[0]?.translatedText || protectedText;
    return translated
      .replace(/ZXNAMEZX/gi, '{name}')
      .replace(/ZXLEADERZX/gi, '{leader}')
      .replace(/ZXAREAZX/gi, '{area}');
  } catch (err) {
    console.warn('Cloud Translate failed:', err);
    return text;
  }
}

async function runSttRecognize(
  token: string,
  audioBase64: string,
  baseMime: string,
  primaryLang: string,
  altLangs: string[]
): Promise<string | null> {
  let config: Record<string, unknown> = {
    languageCode: primaryLang,
    alternativeLanguageCodes: altLangs,
    enableAutomaticPunctuation: true,
    speechContexts: [
      {
        phrases: [
          'YSRCP',
          'Kadapa',
          'Anantapur',
          'Nellore',
          'Badvel',
          'Amzath Basha',
          'Anantha Venkatarami Reddy',
          'Khaleel Ahmed',
          'Dasari Sudha',
          'support',
          'supportive',
          'performance',
          'good',
          'very good',
          'not good',
          'roads',
          'water',
          'drainage',
          'MLA',
          'leader',
          'బాగుంది',
          'మద్దతు',
          'పనితీరు',
        ],
        boost: 8,
      },
    ],
  };

  if (baseMime === 'audio/webm') {
    config = { ...config, encoding: 'WEBM_OPUS', sampleRateHertz: 48000 };
  } else if (baseMime === 'audio/ogg') {
    config = { ...config, encoding: 'OGG_OPUS', sampleRateHertz: 48000 };
  } else if (baseMime === 'audio/mpeg' || baseMime === 'audio/mp3') {
    config = { ...config, encoding: 'MP3', sampleRateHertz: 24000 };
  } else if (baseMime === 'audio/wav') {
    config = { ...config, encoding: 'LINEAR16', sampleRateHertz: 16000 };
  } else {
    config = { ...config, encoding: 'ENCODING_UNSPECIFIED' };
  }

  const res = await fetch(
    'https://speech.googleapis.com/v1p1beta1/speech:recognize',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-goog-user-project': PROJECT_ID,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        config,
        audio: { content: audioBase64 },
      }),
    }
  );

  if (!res.ok) {
    const errTxt = await res.text();
    console.warn(`Cloud STT (${primaryLang}) failed:`, res.status, errTxt.slice(0, 260));
    return null;
  }

  const data = (await res.json()) as {
    results?: Array<{ alternatives?: Array<{ transcript?: string }> }>;
  };

  const transcript = (data.results || [])
    .map((r) => r.alternatives?.[0]?.transcript || '')
    .join(' ')
    .trim();

  return transcript || null;
}

async function transcribeWithCloudSTT(
  audioBase64: string,
  mimeType: string,
  languageCode: InterviewLanguageCode = 'te-IN'
): Promise<string | null> {
  try {
    const token = await getAccessToken();
    const baseMime = normalizeAudioMimeType(mimeType);

    // Primary mixed Telugu + English recognition
    const primary = await runSttRecognize(
      token,
      audioBase64,
      baseMime,
      languageCode,
      languageCode === 'en-IN' ? ['te-IN'] : ['en-IN', 'en-US']
    );
    if (primary) return primary;

    // Fallback to the companion language if citizen answered purely in the other language
    const fallbackLang = languageCode === 'en-IN' ? 'te-IN' : 'en-IN';
    return await runSttRecognize(
      token,
      audioBase64,
      baseMime,
      fallbackLang,
      [languageCode]
    );
  } catch (err) {
    console.warn('Cloud STT error:', err);
    return null;
  }
}

function extractNameAreaFromIntro(englishText: string): {
  extractedName: string | null;
  extractedArea: string | null;
} {
  let extractedName: string | null = null;
  let extractedArea: string | null = null;

  const nameMatch = englishText.match(
    /(?:my name is|i am|this is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/i
  );
  if (nameMatch?.[1]) extractedName = nameMatch[1].trim();

  const areaMatch = englishText.match(
    /(?:from|live in|living in|area is|ward)\s+([A-Za-z0-9\s-]{2,30})/i
  );
  if (areaMatch?.[1]) {
    extractedArea = areaMatch[1].split(/[.,]/)[0].trim();
  }

  return { extractedName, extractedArea };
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
  languageCode?: InterviewLanguageCode;
  questionId: string;
  questionTelugu: string;
  questionEnglish: string;
  fallbackTranscript?: string;
}): Promise<TranscriptionResult> {
  const langOpt = getLanguageOption(params.languageCode);

  const sttTranscript = await transcribeWithCloudSTT(
    params.audioBase64,
    params.mimeType,
    langOpt.code
  );

  if (sttTranscript) {
    const english =
      langOpt.shortCode === 'en'
        ? sttTranscript
        : await translateText(sttTranscript, 'en');
    const localAnswer =
      langOpt.shortCode === 'en'
        ? sttTranscript
        : sttTranscript;

    const extracted =
      params.questionId === 'intro'
        ? extractNameAreaFromIntro(english)
        : { extractedName: null, extractedArea: null };

    return {
      answerTelugu: localAnswer,
      answerEnglish: english,
      heardSpeech: true,
      extractedName: extracted.extractedName,
      extractedArea: extracted.extractedArea,
    };
  }

  if (params.fallbackTranscript && params.fallbackTranscript.trim().length > 0) {
    const raw = params.fallbackTranscript.trim();
    const english =
      langOpt.shortCode === 'en' ? raw : await translateText(raw, 'en');
    return {
      answerTelugu: raw,
      answerEnglish: english,
      heardSpeech: true,
      extractedName: null,
      extractedArea: null,
    };
  }

  return {
    answerTelugu: 'సమాధానం స్పష్టంగా వినిపించలేదు (ఆడియో సేవ్ చేయబడింది)',
    answerEnglish: 'No clear speech detected (audio clip saved)',
    heardSpeech: false,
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

function classifySentimentScore(text: string): number {
  const lower = text.toLowerCase();
  const strongNeg = [
    'not good',
    'no support',
    'not supportive',
    'does not support',
    "doesn't support",
    'bad',
    'poor',
    'worst',
    'never',
    'corrupt',
    'nothing',
    'failed',
    'disappointed',
    'useless',
    'బాగా లేదు',
    'మద్దతు లేదు',
    'లేదు',
    'చేయలేదు',
    'చెడ్డ',
  ];
  const strongPos = [
    'very good',
    'good',
    'great',
    'excellent',
    'yes',
    'supportive',
    'supporting',
    'supports',
    'helpful',
    'helping',
    'best',
    'satisfied',
    'happy',
    'solved',
    'developed',
    'అవును',
    'బాగుంది',
    'చాలా బాగా',
    'మద్దతు ఇస్తున్నారు',
    'మంచి',
  ];

  let score = 0;
  for (const w of strongNeg) {
    if (lower.includes(w)) score -= 2;
  }
  for (const w of strongPos) {
    if (lower.includes(w)) score += 1.5;
  }
  if (/\bnot\s+(good|supportive|helpful|happy|satisfied)\b/i.test(lower)) {
    score -= 3;
  }
  return score;
}

function extractCivicTopics(combinedEnglish: string): string[] {
  const lower = combinedEnglish.toLowerCase();
  const topicMatchers: Array<[string, RegExp]> = [
    ['Roads & Infrastructure', /\b(road|roads|street|bridge|flyover|pothole)\b/],
    ['Water Supply', /\b(water|drinking|pipeline|borewell|tap)\b/],
    ['Drainage & Sanitation', /\b(drain|drainage|garbage|clean|sanitation|sewage)\b/],
    ['Electricity', /\b(power|electricity|current|streetlight|light)\b/],
    ['Public Support', /\b(support|help|assist|stand|care|people)\b/],
    ['Healthcare', /\b(hospital|health|clinic|medical|doctor)\b/],
    ['Education & Youth', /\b(school|college|education|job|jobs|youth)\b/],
    ['Accessibility', /\b(available|meet|office|phone|respond|visit)\b/],
    ['Development Work', /\b(develop|development|work|project|welfare|scheme)\b/],
  ];

  const found: string[] = [];
  for (const [label, regex] of topicMatchers) {
    if (regex.test(lower)) found.push(label);
  }
  if (found.length === 0) found.push('Local Leader Feedback', 'Citizen Voice');
  return found.slice(0, 4);
}

export async function generateFeedbackSummary(params: {
  profile: CallerProfile;
  languageCode?: InterviewLanguageCode;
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
  const langOpt = getLanguageOption(params.languageCode);

  const supportQa = params.qaPairs.find((q) => q.questionId === 'support');
  const perfQa = params.qaPairs.find((q) => q.questionId === 'performance');
  const addQa = params.qaPairs.find((q) => q.questionId === 'additional');

  const combinedEnglish = params.qaPairs.map((q) => q.answerEnglish).join(' ');
  const combinedAll = params.qaPairs
    .map((q) => `${q.answerEnglish} ${q.answerTelugu}`)
    .join(' ');

  const supportScore = supportQa
    ? classifySentimentScore(`${supportQa.answerEnglish} ${supportQa.answerTelugu}`)
    : classifySentimentScore(combinedAll);

  const perfScore = perfQa
    ? classifySentimentScore(`${perfQa.answerEnglish} ${perfQa.answerTelugu}`)
    : supportScore;

  const overallScore =
    supportScore +
    perfScore +
    (addQa ? classifySentimentScore(addQa.answerEnglish) * 0.5 : 0);

  const supportStatus: FeedbackSummaryResult['supportStatus'] =
    supportScore >= 1 ? 'Supportive' : supportScore <= -1 ? 'Not Supportive' : 'Mixed';

  const performanceRating: FeedbackSummaryResult['performanceRating'] =
    perfScore >= 1 ? 'Good' : perfScore <= -1 ? 'Poor' : 'Average';

  const sentiment: FeedbackSummaryResult['sentiment'] =
    overallScore >= 1.5 ? 'Positive' : overallScore <= -1.5 ? 'Negative' : 'Neutral';

  const keyTopics = extractCivicTopics(combinedEnglish);
  const confirmedName =
    params.qaPairs.find((q) => q.extractedName)?.extractedName || params.profile.name;
  const confirmedArea =
    params.qaPairs.find((q) => q.extractedArea)?.extractedArea || params.profile.area;

  const sentences: string[] = [];
  if (supportQa && !supportQa.answerEnglish.startsWith('No clear speech')) {
    sentences.push(
      `On ${params.profile.leaderName}'s support, ${confirmedName} said: "${supportQa.answerEnglish}".`
    );
  } else {
    sentences.push(
      `${confirmedName} shared ${sentiment.toLowerCase()} feedback about ${params.profile.leaderName}.`
    );
  }
  if (perfQa && !perfQa.answerEnglish.startsWith('No clear speech')) {
    sentences.push(`On performance: "${perfQa.answerEnglish}".`);
  }
  if (addQa && !addQa.answerEnglish.startsWith('No clear speech')) {
    sentences.push(`Additional note: "${addQa.answerEnglish}".`);
  }

  const summaryEnglish = sentences.join(' ');
  const summaryLocal =
    langOpt.shortCode === 'en'
      ? summaryEnglish
      : await translateText(summaryEnglish, langOpt.shortCode, 'en');

  return {
    supportStatus,
    performanceRating,
    sentiment,
    summaryTelugu: summaryLocal,
    summaryEnglish,
    keyTopics,
    confirmedName,
    confirmedArea,
  };
}

export function getGcpConfigInfo() {
  return {
    projectId: PROJECT_ID,
    location: VERTEX_LOCATION,
    sttEnabled: true,
    translateEnabled: true,
    elevenLabsEnvConfigured: Boolean(process.env.ELEVENLABS_API_KEY),
  };
}
