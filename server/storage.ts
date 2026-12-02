import { Firestore } from '@google-cloud/firestore';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { CallerProfile, QuestionTemplate } from './questions.js';
import { DEFAULT_QUESTION_TEMPLATES } from './questions.js';
import type { FeedbackSummaryResult } from './gcp.js';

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
  supportStatus: FeedbackSummaryResult['supportStatus'];
  performanceRating: FeedbackSummaryResult['performanceRating'];
  sentiment: FeedbackSummaryResult['sentiment'];
  summaryTelugu: string;
  summaryEnglish: string;
  keyTopics: string[];
  qaItems: StoredQAItem[];
  voiceProvider: string;
}

export interface AudioClipData {
  audioBase64: string;
  mimeType: string;
}

const PROJECT_ID =
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.GCLOUD_PROJECT ||
  'telugu-promo-voice';

const COLLECTION = 'leader_feedback_cards';
const CONFIG_COLLECTION = 'leader_feedback_config';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CARDS_FILE = path.join(DATA_DIR, 'cards.json');
const QUESTIONS_FILE = path.join(DATA_DIR, 'questions.json');
const AUDIO_DIR = path.join(DATA_DIR, 'audio');

let firestore: Firestore | null = null;
let firestoreAvailable: boolean | null = null;

function getFirestore(): Firestore {
  if (!firestore) {
    firestore = new Firestore({ projectId: PROJECT_ID });
  }
  return firestore;
}

async function ensureLocalDirs() {
  await fs.mkdir(AUDIO_DIR, { recursive: true });
}

async function readLocalCards(): Promise<FeedbackCardRecord[]> {
  try {
    const raw = await fs.readFile(CARDS_FILE, 'utf-8');
    return JSON.parse(raw) as FeedbackCardRecord[];
  } catch {
    return [];
  }
}

async function writeLocalCards(cards: FeedbackCardRecord[]) {
  await ensureLocalDirs();
  await fs.writeFile(CARDS_FILE, JSON.stringify(cards, null, 2), 'utf-8');
}

export async function saveFeedbackCard(
  card: FeedbackCardRecord,
  audioClips: Map<number, AudioClipData>
): Promise<'firestore' | 'local'> {
  if (firestoreAvailable !== false) {
    try {
      const db = getFirestore();
      const docRef = db.collection(COLLECTION).doc(card.id);
      await docRef.set(card);

      for (const [index, clip] of audioClips.entries()) {
        await docRef.collection('audio_clips').doc(String(index)).set({
          audioBase64: clip.audioBase64,
          mimeType: clip.mimeType,
          createdAt: card.createdAt,
        });
      }

      firestoreAvailable = true;
      return 'firestore';
    } catch (err) {
      console.warn('Firestore unavailable, falling back to local file storage:', err);
      firestoreAvailable = false;
    }
  }

  await ensureLocalDirs();
  const cards = await readLocalCards();
  cards.unshift(card);
  await writeLocalCards(cards);

  for (const [index, clip] of audioClips.entries()) {
    const clipPath = path.join(AUDIO_DIR, `${card.id}_${index}.json`);
    await fs.writeFile(clipPath, JSON.stringify(clip), 'utf-8');
  }

  return 'local';
}

export async function listFeedbackCards(): Promise<FeedbackCardRecord[]> {
  if (firestoreAvailable !== false) {
    try {
      const db = getFirestore();
      const snap = await db
        .collection(COLLECTION)
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get();
      firestoreAvailable = true;
      return snap.docs.map((doc) => doc.data() as FeedbackCardRecord);
    } catch (err) {
      console.warn('Firestore list failed, falling back to local storage:', err);
      firestoreAvailable = false;
    }
  }

  const cards = await readLocalCards();
  return cards.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getAudioClip(
  cardId: string,
  index: number
): Promise<AudioClipData | null> {
  if (firestoreAvailable !== false) {
    try {
      const db = getFirestore();
      const doc = await db
        .collection(COLLECTION)
        .doc(cardId)
        .collection('audio_clips')
        .doc(String(index))
        .get();
      firestoreAvailable = true;
      if (doc.exists) {
        return doc.data() as AudioClipData;
      }
      return null;
    } catch (err) {
      console.warn('Firestore getAudioClip failed, falling back to local:', err);
      firestoreAvailable = false;
    }
  }

  try {
    const clipPath = path.join(AUDIO_DIR, `${cardId}_${index}.json`);
    const raw = await fs.readFile(clipPath, 'utf-8');
    return JSON.parse(raw) as AudioClipData;
  } catch {
    return null;
  }
}

export async function deleteFeedbackCard(cardId: string): Promise<void> {
  if (firestoreAvailable !== false) {
    try {
      const db = getFirestore();
      const docRef = db.collection(COLLECTION).doc(cardId);
      const clips = await docRef.collection('audio_clips').get();
      const batch = db.batch();
      clips.forEach((c) => batch.delete(c.ref));
      batch.delete(docRef);
      await batch.commit();
      firestoreAvailable = true;
      return;
    } catch (err) {
      console.warn('Firestore delete failed, falling back to local:', err);
      firestoreAvailable = false;
    }
  }

  const cards = await readLocalCards();
  const filtered = cards.filter((c) => c.id !== cardId);
  await writeLocalCards(filtered);
}

export async function getQuestionTemplates(): Promise<QuestionTemplate[]> {
  if (firestoreAvailable !== false) {
    try {
      const db = getFirestore();
      const doc = await db.collection(CONFIG_COLLECTION).doc('questions').get();
      firestoreAvailable = true;
      if (doc.exists) {
        const data = doc.data() as { templates?: QuestionTemplate[] };
        if (Array.isArray(data.templates) && data.templates.length > 0) {
          return data.templates;
        }
      }
      return DEFAULT_QUESTION_TEMPLATES;
    } catch (err) {
      console.warn('Firestore getQuestionTemplates failed, falling back to local:', err);
      firestoreAvailable = false;
    }
  }

  try {
    const raw = await fs.readFile(QUESTIONS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as QuestionTemplate[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // use defaults
  }
  return DEFAULT_QUESTION_TEMPLATES;
}

export async function saveQuestionTemplates(
  templates: QuestionTemplate[]
): Promise<QuestionTemplate[]> {
  const sanitized = templates.length > 0 ? templates : DEFAULT_QUESTION_TEMPLATES;

  if (firestoreAvailable !== false) {
    try {
      const db = getFirestore();
      await db.collection(CONFIG_COLLECTION).doc('questions').set({
        templates: sanitized,
        updatedAt: new Date().toISOString(),
      });
      firestoreAvailable = true;
      return sanitized;
    } catch (err) {
      console.warn('Firestore saveQuestionTemplates failed, falling back to local:', err);
      firestoreAvailable = false;
    }
  }

  await ensureLocalDirs();
  await fs.writeFile(QUESTIONS_FILE, JSON.stringify(sanitized, null, 2), 'utf-8');
  return sanitized;
}

export function getStorageMode(): string {
  if (firestoreAvailable === true) return 'firestore';
  if (firestoreAvailable === false) return 'local';
  return 'firestore (auto)';
}
