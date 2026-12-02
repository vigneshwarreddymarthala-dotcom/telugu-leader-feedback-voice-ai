import textToSpeech from '@google-cloud/text-to-speech';
import { GoogleGenAI } from '@google/genai';
import { GoogleAuth } from 'google-auth-library';
import type { CallerProfile } from './questions.js';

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

/**
 * Translate text using Google Cloud Translation v2 API via ADC.
 */
export async function translateText(
  text: string,
  target: 'en' | 'te',
  source?: 'en' | 'te'
): Promise<string> {
  if (!text.trim()) return text;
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
          q: text,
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
    return data.data?.translations?.[0]?.translatedText || text;
  } catch (err) {
    console.warn('Cloud Translate failed:', err);
    return text;
  }
}

/**
 * Transcribe Telugu speech using Google Cloud Speech-to-Text v1p1beta1 via ADC.
 */
async function transcribeWithCloudSTT(
  audioBase64: string,
  mimeType: string
): Promise<string | null> {
  try {
    const token = await getAccessToken();
    const baseMime = normalizeAudioMimeType(mimeType);

    let config: Record<string, unknown> = {
      languageCode: 'te-IN',
      alternativeLanguageCodes: ['en-IN'],
      enableAutomaticPunctuation: true,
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
      console.warn('Cloud STT failed:', res.status, errTxt.slice(0, 300));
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
  questionId: string;
  questionTelugu: string;
  questionEnglish: string;
  fallbackTranscript?: string;
}): Promise<TranscriptionResult> {
  // 1. Primary on Google Cloud: Cloud Speech-to-Text (te-IN) + Cloud Translation (te -> en)
  const sttTranscript = await transcribeWithCloudSTT(
    params.audioBase64,
    params.mimeType
  );

  if (sttTranscript) {
    const english = await translateText(sttTranscript, 'en');
    const isTeluguScript = /[\u0C00-\u0C7F]/.test(sttTranscript);
    const telugu = isTeluguScript
      ? sttTranscript
      : await translateText(sttTranscript, 'te');

    const extracted =
      params.questionId === 'intro'
        ? extractNameAreaFromIntro(english)
        : { extractedName: null, extractedArea: null };

    return {
      answerTelugu: telugu,
      answerEnglish: english,
      heardSpeech: true,
      extractedName: extracted.extractedName,
      extractedArea: extracted.extractedArea,
    };
  }

  // 2. Optional Gemini multimodal fallback if configured with active credits
  if (process.env.GEMINI_API_KEY) {
    try {
      const prompt = `Transcribe this Telugu civic feedback voice answer to: "${params.questionEnglish}".
Return ONLY JSON: {"answerTelugu":"...","answerEnglish":"...","heardSpeech":true,"extractedName":null,"extractedArea":null}`;
      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: normalizeAudioMimeType(params.mimeType),
                  data: params.audioBase64,
                },
              },
            ],
          },
        ],
        config: { responseMimeType: 'application/json', temperature: 0.1 },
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
      console.warn('Gemini transcribe fallback unavailable:', err);
    }
  }

  // 3. Browser SpeechRecognition fallback if available
  if (params.fallbackTranscript && params.fallbackTranscript.trim().length > 0) {
    const raw = params.fallbackTranscript.trim();
    const english = await translateText(raw, 'en');
    const isTelugu = /[\u0C00-\u0C7F]/.test(raw);
    const telugu = isTelugu ? raw : await translateText(raw, 'te');
    return {
      answerTelugu: telugu,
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
  // Negation override: "not good" / "not supportive" should stay negative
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
  // Try Gemini first if configured with active credits
  if (process.env.GEMINI_API_KEY) {
    try {
      const transcriptText = params.qaPairs
        .map(
          (item, idx) =>
            `Q${idx + 1} (${item.questionEnglish}):\n  Telugu: ${item.answerTelugu}\n  English: ${item.answerEnglish}`
        )
        .join('\n\n');

      const prompt = `Analyze this Telugu voice call citizen feedback about local leader "${params.profile.leaderName}".
Caller Profile: Name="${params.profile.name}", Area="${params.profile.area}".
Q&A:
${transcriptText}

Return ONLY valid JSON:
{
  "supportStatus": "Supportive" | "Not Supportive" | "Mixed",
  "performanceRating": "Good" | "Average" | "Poor",
  "sentiment": "Positive" | "Neutral" | "Negative",
  "summaryTelugu": "2-3 sentences in Telugu summarizing the feedback",
  "summaryEnglish": "2-3 sentences in English summarizing the feedback",
  "keyTopics": ["2-4 short tags"],
  "confirmedName": "spoken name if given, else '${params.profile.name}'",
  "confirmedArea": "spoken area if given, else '${params.profile.area}'"
}`;

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { responseMimeType: 'application/json', temperature: 0.2 },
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
          summaryTelugu: parsed.summaryTelugu,
          summaryEnglish: parsed.summaryEnglish,
          keyTopics:
            Array.isArray(parsed.keyTopics) && parsed.keyTopics.length > 0
              ? parsed.keyTopics.slice(0, 5)
              : ['Local Leader Feedback'],
          confirmedName: parsed.confirmedName || params.profile.name,
          confirmedArea: parsed.confirmedArea || params.profile.area,
        };
      }
    } catch (err) {
      console.warn('Gemini summary unavailable, using Google Cloud Translation + Analyzer:', err);
    }
  }

  // Always-working Google Cloud Translation + Structured Civic Feedback Analyzer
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

  const overallScore = supportScore + perfScore + (addQa ? classifySentimentScore(addQa.answerEnglish) * 0.5 : 0);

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
      `On leader support, ${confirmedName} noted: "${supportQa.answerEnglish}".`
    );
  } else {
    sentences.push(
      `${confirmedName} shared ${sentiment.toLowerCase()} feedback about ${params.profile.leaderName}.`
    );
  }
  if (perfQa && !perfQa.answerEnglish.startsWith('No clear speech')) {
    sentences.push(`Regarding performance, they shared: "${perfQa.answerEnglish}".`);
  }
  if (addQa && !addQa.answerEnglish.startsWith('No clear speech')) {
    sentences.push(`Additional remarks: "${addQa.answerEnglish}".`);
  }

  const summaryEnglish = sentences.join(' ');
  const summaryTelugu = await translateText(summaryEnglish, 'te', 'en');

  return {
    supportStatus,
    performanceRating,
    sentiment,
    summaryTelugu,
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
