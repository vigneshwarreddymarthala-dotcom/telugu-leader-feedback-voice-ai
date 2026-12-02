export type InterviewLanguageCode =
  | 'te-IN'
  | 'en-IN'
  | 'hi-IN'
  | 'ta-IN'
  | 'kn-IN';

export interface LanguageOption {
  code: InterviewLanguageCode;
  shortCode: 'te' | 'en' | 'hi' | 'ta' | 'kn';
  nameNative: string;
  nameEnglish: string;
}

export interface RegionLeader {
  id: string;
  regionName: string;
  regionLocal?: string;
  leaderName: string;
  leaderLocal?: string;
  party?: string;
}

export interface CallerProfile {
  id: string;
  name: string;
  area: string;
  phone: string;
  leaderName: string;
  party?: string;
  constituency?: string;
}

export interface QuestionTemplate {
  id: string;
  labelTelugu: string;
  labelEnglish: string;
  textTelugu: string;
  textEnglish: string;
}

export interface InterviewQuestion {
  id: string;
  order: number;
  labelTelugu: string;
  labelEnglish: string;
  textTelugu: string;
  textEnglish: string;
}

export interface StoredQAItem {
  questionId: string;
  order: number;
  labelTelugu: string;
  labelEnglish: string;
  questionTelugu: string;
  questionEnglish: string;
  answerTelugu: string;
  answerEnglish: string;
  hasAudio: boolean;
  audioUrl: string | null;
  audioDurationSec: number;
  mimeType: string | null;
}

export interface FeedbackCardRecord {
  id: string;
  createdAt: string;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  profile: CallerProfile;
  confirmedName: string;
  confirmedArea: string;
  supportStatus: 'Supportive' | 'Not Supportive' | 'Mixed';
  performanceRating: 'Good' | 'Average' | 'Poor';
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  summaryTelugu: string;
  summaryEnglish: string;
  keyTopics: string[];
  qaItems: StoredQAItem[];
  voiceProvider: string;
}

export type DisplayLang = 'both' | 'telugu' | 'english';

export interface VoiceSettings {
  provider: 'google' | 'elevenlabs';
  voiceGender: 'female' | 'male';
  elevenLabsApiKey: string;
  elevenLabsVoiceId: string;
  displayLang: DisplayLang;
  autoAdvance: boolean;
}
