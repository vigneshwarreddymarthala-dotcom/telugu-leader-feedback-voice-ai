import { useEffect, useRef, useState } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  Volume2,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type {
  CallerProfile,
  FeedbackCardRecord,
  InterviewLanguageCode,
  InterviewQuestion,
  QuestionTemplate,
  VoiceSettings,
} from '../types';
import {
  blobToBase64,
  createUnlockedAudioContext,
  encodePcmToWav16k,
  ensureSttCompatibleBlob,
  formatDuration,
  getSupportedAudioMimeType,
  isIOSDevice,
  playAudioBlobOnContext,
  playRingTone,
  speakWithBrowserFallback,
} from '../utils/audio';
import { FeedbackCard } from './FeedbackCard';

type CallPhase =
  | 'idle'
  | 'ringing'
  | 'ai_speaking'
  | 'listening'
  | 'transcribing'
  | 'generating'
  | 'completed';

interface RecordedAnswerDraft {
  questionId: string;
  order: number;
  labelTelugu: string;
  labelEnglish: string;
  questionTelugu: string;
  questionEnglish: string;
  answerTelugu: string;
  answerEnglish: string;
  audioBase64: string | null;
  mimeType: string | null;
  audioDurationSec: number;
  extractedName: string | null;
  extractedArea: string | null;
}

interface CallInterfaceProps {
  profile: CallerProfile;
  settings: VoiceSettings;
  interviewLanguage: InterviewLanguageCode;
  questionTemplates: QuestionTemplate[];
  onCardCreated: (card: FeedbackCardRecord) => void;
  onCallActiveChange: (active: boolean) => void;
}

export function CallInterface({
  profile,
  settings,
  interviewLanguage,
  questionTemplates,
  onCardCreated,
  onCallActiveChange,
}: CallInterfaceProps) {
  const [phase, setPhase] = useState<CallPhase>('idle');
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [callSeconds, setCallSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [statusNote, setStatusNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedAnswers, setCompletedAnswers] = useState<RecordedAnswerDraft[]>([]);
  const [createdCard, setCreatedCard] = useState<FeedbackCardRecord | null>(null);
  const [speechDetected, setSpeechDetected] = useState(false);

  const cancelledRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const stopAudioSourceRef = useRef<(() => void) | null>(null);
  const stopListeningResolveRef = useRef<(() => void) | null>(null);
  const vadFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const callStartedAtRef = useRef<string>('');
  const callStartTimestampRef = useRef<number>(0);

  const isCallActive =
    phase !== 'idle' && phase !== 'completed';

  useEffect(() => {
    onCallActiveChange(isCallActive);
  }, [isCallActive, onCallActiveChange]);

  // Call timer
  useEffect(() => {
    if (!isCallActive) return;
    const timer = window.setInterval(() => {
      setCallSeconds(
        Math.max(0, Math.floor((Date.now() - callStartTimestampRef.current) / 1000))
      );
    }, 500);
    return () => window.clearInterval(timer);
  }, [isCallActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      cleanupMedia();
    };
  }, []);

  function cleanupMedia() {
    if (vadFrameRef.current) {
      cancelAnimationFrame(vadFrameRef.current);
      vadFrameRef.current = null;
    }
    if (stopAudioSourceRef.current) {
      try {
        stopAudioSourceRef.current();
      } catch {
        // ignore
      }
      stopAudioSourceRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setMicLevel(0);
  }

  const ttsPreloadMapRef = useRef<Map<string, Promise<{ blob: Blob; provider: string } | null>>>(new Map());

  function fetchTtsClip(
    text: string,
    langCode: InterviewLanguageCode
  ): Promise<{ blob: Blob; provider: string } | null> {
    const key = `${langCode}:${settings.provider}:${settings.voiceGender}:${text}`;
    const existing = ttsPreloadMapRef.current.get(key);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (settings.provider === 'elevenlabs' && settings.elevenLabsApiKey.trim()) {
          headers['x-elevenlabs-key'] = settings.elevenLabsApiKey.trim();
        }
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            text,
            languageCode: langCode,
            provider: settings.provider,
            voiceGender: settings.voiceGender,
            elevenLabsVoiceId: settings.elevenLabsVoiceId || undefined,
          }),
        });
        if (!res.ok) return null;
        const provider = res.headers.get('X-TTS-Provider') || settings.provider;
        const blob = await res.blob();
        return { blob, provider };
      } catch {
        return null;
      }
    })();

    ttsPreloadMapRef.current.set(key, promise);
    return promise;
  }

  async function speakTelugu(
    text: string,
    langCode: InterviewLanguageCode = interviewLanguage
  ): Promise<string> {
    if (cancelledRef.current) return settings.provider;

    try {
      const clip = await fetchTtsClip(text, langCode);
      if (!clip) throw new Error('TTS unavailable');
      if (cancelledRef.current) return clip.provider;

      // Primary path: play via the already-unlocked shared AudioContext (works reliably on iPhone Safari & Chrome iOS!)
      if (audioCtxRef.current) {
        try {
          await playAudioBlobOnContext(
            audioCtxRef.current,
            clip.blob,
            (stopFn) => {
              stopAudioSourceRef.current = stopFn;
            }
          );
          stopAudioSourceRef.current = null;
          return clip.provider;
        } catch {
          stopAudioSourceRef.current = null;
          // fall through to HTMLAudioElement fallback
        }
      }

      const url = URL.createObjectURL(clip.blob);
      await new Promise<void>((resolve) => {
        const audio = new Audio(url);
        audio.setAttribute('playsinline', 'true');
        audioElRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          audioElRef.current = null;
          resolve();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          audioElRef.current = null;
          resolve();
        };
        audio.play().catch(() => {
          URL.revokeObjectURL(url);
          audioElRef.current = null;
          resolve();
        });
      });

      return clip.provider;
    } catch {
      if (!cancelledRef.current) {
        await speakWithBrowserFallback(text);
      }
      return 'browser-fallback';
    }
  }

  /**
   * Direct Web Audio 16kHz mono PCM WAV recorder.
   * Used on iPhone (iOS Safari & Chrome on iOS) where MediaRecorder + audio/mp4 is unreliable.
   */
  async function recordUserAnswerViaWebAudio(
    stream: MediaStream,
    ctx: AudioContext
  ): Promise<{
    blob: Blob;
    mimeType: string;
    durationSec: number;
    fallbackTranscript: string;
  }> {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const startTime = Date.now();
    setSpeechDetected(false);

    return new Promise((resolve) => {
      let stopped = false;
      const pcmChunks: Float32Array[] = [];
      let heardSpeechAt: number | null = null;
      let lastSoundAt = Date.now();
      const maxDurationMs = 35000;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;

      const finishRecording = () => {
        if (stopped) return;
        stopped = true;
        stopListeningResolveRef.current = null;
        setMicLevel(0);

        try {
          processor.onaudioprocess = null;
          source.disconnect();
          processor.disconnect();
          silentGain.disconnect();
        } catch {
          // ignore
        }

        const wavBlob = encodePcmToWav16k(pcmChunks, ctx.sampleRate);
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startTime) / 1000)
        );
        resolve({
          blob: wavBlob,
          mimeType: 'audio/wav',
          durationSec,
          fallbackTranscript: '',
        });
      };

      stopListeningResolveRef.current = finishRecording;

      processor.onaudioprocess = (event) => {
        if (stopped || cancelledRef.current) return;
        const input = event.inputBuffer.getChannelData(0);
        // Copy samples so buffer reuse doesn't overwrite recorded audio
        const copy = new Float32Array(input.length);
        copy.set(input);
        pcmChunks.push(copy);

        // Compute live RMS for visualizer + VAD
        let sum = 0;
        for (let i = 0; i < copy.length; i++) {
          sum += copy[i] * copy[i];
        }
        const rms = Math.sqrt(sum / copy.length);
        const level = Math.min(100, Math.round(rms * 420));
        setMicLevel(level);

        const now = Date.now();
        // Slightly more sensitive threshold on iPhone mic
        if (rms > 0.02) {
          if (!heardSpeechAt) {
            heardSpeechAt = now;
            setSpeechDetected(true);
          }
          lastSoundAt = now;
        }

        if (
          settings.autoAdvance &&
          heardSpeechAt &&
          now - heardSpeechAt > 1000 &&
          now - lastSoundAt > 1900
        ) {
          finishRecording();
          return;
        }

        if (now - startTime > maxDurationMs) {
          finishRecording();
        }
      };

      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);
    });
  }

  async function recordUserAnswer(
    stream: MediaStream
  ): Promise<{
    blob: Blob;
    mimeType: string;
    durationSec: number;
    fallbackTranscript: string;
  }> {
    const mimeType = getSupportedAudioMimeType();
    const useWebAudioPcm =
      isIOSDevice() ||
      typeof MediaRecorder === 'undefined' ||
      (!mimeType.includes('webm') && !mimeType.includes('ogg'));

    if (useWebAudioPcm && audioCtxRef.current) {
      return recordUserAnswerViaWebAudio(stream, audioCtxRef.current);
    }

    const chunks: Blob[] = [];
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
      : new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;

    // Only use optional Web Speech fallback on non-iOS desktop browsers
    let browserTranscript = '';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let speechRec: any = null;
    if (!isIOSDevice()) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const SpeechRecCtor =
          (window as unknown as { SpeechRecognition?: any }).SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: any })
            .webkitSpeechRecognition;
        if (SpeechRecCtor) {
          speechRec = new SpeechRecCtor();
          speechRec.lang = 'te-IN';
          speechRec.continuous = true;
          speechRec.interimResults = false;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          speechRec.onresult = (event: any) => {
            const parts: string[] = [];
            for (let i = 0; i < event.results.length; i++) {
              parts.push(event.results[i][0].transcript);
            }
            browserTranscript = parts.join(' ').trim();
          };
          speechRec.onerror = () => {};
          speechRec.start();
        }
      } catch {
        speechRec = null;
      }
    }

    const startTime = Date.now();
    setSpeechDetected(false);

    return new Promise((resolve) => {
      let stopped = false;
      let micSourceNode: MediaStreamAudioSourceNode | null = null;
      let analyserNode: AnalyserNode | null = null;

      const finishRecording = () => {
        if (stopped) return;
        stopped = true;
        stopListeningResolveRef.current = null;

        if (vadFrameRef.current) {
          cancelAnimationFrame(vadFrameRef.current);
          vadFrameRef.current = null;
        }
        try {
          micSourceNode?.disconnect();
          analyserNode?.disconnect();
        } catch {
          // ignore
        }
        setMicLevel(0);

        if (speechRec) {
          try {
            speechRec.stop();
          } catch {
            // ignore
          }
        }

        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      };

      stopListeningResolveRef.current = finishRecording;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: finalMime });
        const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
        resolve({
          blob,
          mimeType: finalMime,
          durationSec,
          fallbackTranscript: browserTranscript,
        });
      };

      recorder.start(250);

      // Real-time microphone level meter + optional VAD auto-advance using our shared unlocked AudioContext
      try {
        const ctx = audioCtxRef.current || createUnlockedAudioContext();
        if (ctx) {
          if (ctx.state === 'suspended') {
            void ctx.resume();
          }
          micSourceNode = ctx.createMediaStreamSource(stream);
          analyserNode = ctx.createAnalyser();
          analyserNode.fftSize = 512;
          micSourceNode.connect(analyserNode);

          const dataArray = new Uint8Array(analyserNode.fftSize);
          let heardSpeechAt: number | null = null;
          let lastSoundAt = Date.now();
          const maxDurationMs = 35000;

          const checkAudio = () => {
            if (stopped || cancelledRef.current || !analyserNode) return;
            analyserNode.getByteTimeDomainData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const val = (dataArray[i] - 128) / 128;
              sum += val * val;
            }
            const rms = Math.sqrt(sum / dataArray.length);
            const level = Math.min(100, Math.round(rms * 380));
            setMicLevel(level);

            const now = Date.now();
            if (rms > 0.025) {
              if (!heardSpeechAt) {
                heardSpeechAt = now;
                setSpeechDetected(true);
              }
              lastSoundAt = now;
            }

            if (
              settings.autoAdvance &&
              heardSpeechAt &&
              now - heardSpeechAt > 1000 &&
              now - lastSoundAt > 1850
            ) {
              finishRecording();
              return;
            }

            if (now - startTime > maxDurationMs) {
              finishRecording();
              return;
            }

            vadFrameRef.current = requestAnimationFrame(checkAudio);
          };

          vadFrameRef.current = requestAnimationFrame(checkAudio);
        }
      } catch {
        // Fallback — user can tap Done Speaking
      }
    });
  }

  async function handleStartRing() {
    setErrorMsg(null);
    setCreatedCard(null);
    setCompletedAnswers([]);
    setCurrentIdx(0);
    setCallSeconds(0);
    cancelledRef.current = false;

    // CRITICAL FOR iPHONE: Create & unlock one shared AudioContext SYNCHRONOUSLY inside the user tap gesture!
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
    }
    const sharedCtx = createUnlockedAudioContext();
    audioCtxRef.current = sharedCtx;

    try {
      setPhase('ringing');
      setStatusNote('Requesting microphone & connecting to AI Voice Agent...');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          'Microphone is unavailable in this browser. Please open the link in Safari or Chrome over HTTPS.'
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: isIOSDevice()
          ? true
          : {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
      });

      if (cancelledRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;

      // Re-resume AudioContext after iOS mic permission prompt (iOS suspends AudioContext during permission dialogs)
      if (sharedCtx && sharedCtx.state === 'suspended') {
        await sharedCtx.resume().catch(() => {});
      }

      // Fetch questions immediately in parallel with a short natural ringtone
      const questionsPromise = fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile }),
      }).then((r) => {
        if (!r.ok) throw new Error('Failed to load interview questions');
        return r.json() as Promise<{
          language?: InterviewLanguageCode;
          questions: InterviewQuestion[];
          closingTelugu: string;
        }>;
      });

      // Kick off Q1 audio preload the moment questions arrive, while ringtone is still playing!
      const qDataAndPreload = questionsPromise.then(async (data) => {
        const lang: InterviewLanguageCode = data.language || interviewLanguage;
        if (data.questions[0]) {
          await fetchTtsClip(data.questions[0].textTelugu, lang);
        }
        for (let idx = 1; idx < data.questions.length; idx++) {
          void fetchTtsClip(data.questions[idx].textTelugu, lang);
        }
        void fetchTtsClip(data.closingTelugu, lang);
        return data;
      });

      const [loadedPayload] = await Promise.all([
        qDataAndPreload,
        playRingTone(850, sharedCtx),
      ]);

      const {
        language: activeLang,
        questions: loadedQuestions,
        closingTelugu,
      } = loadedPayload;
      const callLang: InterviewLanguageCode = activeLang || interviewLanguage;

      if (cancelledRef.current) return;

      setQuestions(loadedQuestions);
      callStartedAtRef.current = new Date().toISOString();
      callStartTimestampRef.current = Date.now();

      const transcriptionPromises: Array<Promise<RecordedAnswerDraft>> = [];
      let voiceProviderUsed: string = settings.provider;

      for (let i = 0; i < loadedQuestions.length; i++) {
        if (cancelledRef.current) return;
        const q = loadedQuestions[i];
        setCurrentIdx(i);

        // 1. AI asks question immediately (already preloaded in memory!)
        setPhase('ai_speaking');
        setStatusNote(`Question ${i + 1} of ${loadedQuestions.length}`);
        voiceProviderUsed = await speakTelugu(q.textTelugu, callLang);
        if (cancelledRef.current) return;

        // 2. Listen & record user's voice answer
        setPhase('listening');
        setStatusNote(
          settings.autoAdvance
            ? 'Listening... speak naturally (moves on when you pause)'
            : 'Listening... tap Done Speaking when finished'
        );

        const recording = await recordUserAnswer(stream);
        if (cancelledRef.current) return;

        // 3. Transcribe in the background so we IMMEDIATELY ask the next question with zero robotic delay!
        const bgTranscribe = (async (): Promise<RecordedAnswerDraft> => {
          const preparedAudio = await ensureSttCompatibleBlob(
            recording.blob,
            recording.mimeType
          );
          const audioBase64 = await blobToBase64(preparedAudio.blob);
          let answerTelugu = 'సమాధానం నమోదైంది';
          let answerEnglish = 'Answer recorded';
          let extractedName: string | null = null;
          let extractedArea: string | null = null;

          try {
            const tRes = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64,
                mimeType: preparedAudio.mimeType,
                languageCode: callLang,
                questionId: q.id,
                questionTelugu: q.textTelugu,
                questionEnglish: q.textEnglish,
                fallbackTranscript: recording.fallbackTranscript,
              }),
            });
            if (tRes.ok) {
              const tData = await tRes.json();
              answerTelugu = tData.answerTelugu || answerTelugu;
              answerEnglish = tData.answerEnglish || answerEnglish;
              extractedName = tData.extractedName || null;
              extractedArea = tData.extractedArea || null;
            }
          } catch {
            if (recording.fallbackTranscript) {
              answerTelugu = recording.fallbackTranscript;
              answerEnglish = recording.fallbackTranscript;
            }
          }

          return {
            questionId: q.id,
            order: q.order,
            labelTelugu: q.labelTelugu,
            labelEnglish: q.labelEnglish,
            questionTelugu: q.textTelugu,
            questionEnglish: q.textEnglish,
            answerTelugu,
            answerEnglish,
            audioBase64,
            mimeType: preparedAudio.mimeType,
            audioDurationSec: recording.durationSec,
            extractedName,
            extractedArea,
          };
        })();

        transcriptionPromises.push(bgTranscribe);
        // Update progress dot immediately
        setCompletedAnswers((prev) => [
          ...prev,
          {
            questionId: q.id,
            order: q.order,
            labelTelugu: q.labelTelugu,
            labelEnglish: q.labelEnglish,
            questionTelugu: q.textTelugu,
            questionEnglish: q.textEnglish,
            answerTelugu: '',
            answerEnglish: '',
            audioBase64: null,
            mimeType: null,
            audioDurationSec: recording.durationSec,
            extractedName: null,
            extractedArea: null,
          },
        ]);
      }

      if (cancelledRef.current) return;

      // 4. Play warm thank-you closing while finishing background transcriptions & creating the Feedback Card!
      setPhase('generating');
      setStatusNote('Finalizing your Feedback Card...');

      const endedAt = new Date().toISOString();
      const totalDurationSec = Math.max(
        1,
        Math.round((Date.now() - callStartTimestampRef.current) / 1000)
      );

      const [, gatheredAnswers] = await Promise.all([
        speakTelugu(closingTelugu, callLang),
        Promise.all(transcriptionPromises),
      ]);

      if (cancelledRef.current) return;
      setCompletedAnswers(gatheredAnswers);

      const cardResponse = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          languageCode: callLang,
          startedAt: callStartedAtRef.current,
          endedAt,
          durationSec: totalDurationSec,
          qaItems: gatheredAnswers,
          voiceProvider: voiceProviderUsed,
        }),
      });

      cleanupMedia();
      if (cancelledRef.current) return;

      if (!cardResponse.ok) {
        throw new Error('Could not save feedback card');
      }

      const { card }: { card: FeedbackCardRecord } = await cardResponse.json();
      setCreatedCard(card);
      onCardCreated(card);
      setPhase('completed');
      setStatusNote('Feedback Card created!');
    } catch (err) {
      cleanupMedia();
      if (cancelledRef.current) return;
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was blocked. Please allow microphone access in your browser and press Ring again.'
          : err instanceof Error
            ? err.message
            : 'Call could not be completed.';
      setErrorMsg(msg);
      setPhase('idle');
    }
  }

  function handleDoneSpeaking() {
    if (stopListeningResolveRef.current) {
      stopListeningResolveRef.current();
    }
  }

  function handleHangUp() {
    cancelledRef.current = true;
    if (stopListeningResolveRef.current) {
      stopListeningResolveRef.current();
    }
    cleanupMedia();
    setPhase('idle');
    setStatusNote('');
  }

  const activeQuestion = questions[currentIdx];

  return (
    <div className="space-y-6">
      {/* Main Call Stage */}
      {phase !== 'completed' && (
        <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10">
          {/* Subtle decorative radial glow */}
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl" />

          {/* Top Call Bar */}
          <div className="relative flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  phase === 'idle'
                    ? 'bg-slate-500'
                    : phase === 'listening'
                      ? 'animate-pulse bg-rose-400'
                      : 'animate-pulse bg-emerald-400'
                }`}
              />
              <span className="font-semibold tracking-wide uppercase">
                {phase === 'idle'
                  ? 'Ready to Call'
                  : phase === 'ringing'
                    ? 'Ringing...'
                    : phase === 'ai_speaking'
                      ? 'AI Speaking (తెలుగు)'
                      : phase === 'listening'
                        ? 'Recording Your Voice'
                        : phase === 'transcribing'
                          ? 'Processing Answer'
                          : 'Creating Feedback Card'}
              </span>
            </div>

            {isCallActive && (
              <div className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
                {formatDuration(callSeconds)}
              </div>
            )}
          </div>

          {/* Centerpiece Content */}
          <div className="relative mt-8 flex flex-col items-center text-center">
            {phase === 'idle' ? (
              <>
                <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {profile.leaderName} · {profile.area}
                  </span>
                </div>

                <h2 className="font-telugu mt-1.5 max-w-xl text-xl font-bold tracking-tight text-white sm:text-2xl">
                  మీ నాయకుడిపై అభిప్రాయం చెప్పండి
                </h2>
                <p className="mt-1 max-w-sm text-xs text-slate-300 sm:text-sm">
                  Tap <strong className="text-white">Ring</strong> to answer{' '}
                  {questionTemplates.length || 4} quick voice questions about{' '}
                  <strong className="text-emerald-300">{profile.leaderName}</strong>.
                </p>

                {/* Big Pulsing Ring Button */}
                <div className="relative my-8 flex items-center justify-center sm:my-10">
                  <span className="animate-ring-pulse absolute h-32 w-32 rounded-full bg-emerald-500/35" />
                  <span className="animate-ring-pulse-delayed absolute h-32 w-32 rounded-full bg-emerald-400/25" />
                  <button
                    type="button"
                    onClick={handleStartRing}
                    className="group relative flex h-32 w-32 flex-col items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-2xl shadow-emerald-500/40 ring-4 ring-emerald-400/30 transition-transform duration-200 hover:scale-105 active:scale-95"
                  >
                    <Phone className="h-9 w-9 transition-transform group-hover:rotate-12" />
                    <span className="mt-1.5 text-base font-extrabold tracking-wide uppercase">
                      Ring
                    </span>
                    <span className="font-telugu text-[11px] font-medium text-emerald-50">
                      కాల్ చేయండి
                    </span>
                  </button>
                </div>

                {/* Live Admin-Configured Questions Preview */}
                <div className="grid w-full max-w-2xl grid-cols-2 gap-2 text-left sm:grid-cols-4">
                  {(questionTemplates.length > 0
                    ? questionTemplates
                    : [
                        { id: '1', labelTelugu: 'పేరు & ప్రాంతం', labelEnglish: 'Name & Area' },
                        { id: '2', labelTelugu: 'నాయకుడి మద్దతు', labelEnglish: 'Leader Support' },
                        { id: '3', labelTelugu: 'పనితీరు', labelEnglish: 'Performance' },
                        { id: '4', labelTelugu: 'ఇతర మాటలు', labelEnglish: 'Anything Else' },
                      ]
                  ).map((step, i) => (
                    <div
                      key={step.id}
                      className="rounded-xl border border-white/10 bg-white/5 p-2.5 sm:p-3"
                    >
                      <span className="text-[10px] font-bold text-emerald-400">
                        Q{i + 1}
                      </span>
                      <div className="font-telugu mt-0.5 truncate text-xs font-semibold text-white">
                        {step.labelTelugu}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {step.labelEnglish}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                {/* Progress Stepper */}
                {questions.length > 0 && (
                  <div className="mb-6 flex items-center gap-2">
                    {questions.map((q, idx) => {
                      const done = idx < completedAnswers.length;
                      const current = idx === currentIdx && phase !== 'generating';
                      return (
                        <div key={q.id} className="flex items-center gap-2">
                          <div
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                              done
                                ? 'bg-emerald-500 text-white'
                                : current
                                  ? 'bg-white text-slate-900 ring-4 ring-emerald-400/30'
                                  : 'bg-white/10 text-slate-400'
                            }`}
                          >
                            {done ? '✓' : idx + 1}
                          </div>
                          {idx < questions.length - 1 && (
                            <div
                              className={`h-0.5 w-6 sm:w-10 ${
                                done ? 'bg-emerald-500' : 'bg-white/15'
                              }`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Animated Voice Orb */}
                <div className="relative my-4 flex h-32 w-32 items-center justify-center">
                  {phase === 'ringing' && (
                    <>
                      <span className="animate-ring-pulse absolute h-28 w-28 rounded-full bg-emerald-500/40" />
                      <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
                        <Phone className="h-9 w-9 animate-bounce" />
                      </div>
                    </>
                  )}

                  {phase === 'ai_speaking' && (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-teal-500/20 ring-2 ring-emerald-400/50">
                      <div className="flex items-center gap-1.5">
                        {[0, 1, 2, 3, 4].map((bar) => (
                          <span
                            key={bar}
                            style={{ animationDelay: `${bar * 120}ms` }}
                            className="animate-voice-bar h-10 w-1.5 rounded-full bg-emerald-400"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {phase === 'listening' && (
                    <div className="relative flex items-center justify-center">
                      <div
                        style={{
                          transform: `scale(${1 + micLevel / 140})`,
                        }}
                        className="absolute h-28 w-28 rounded-full bg-rose-500/30 transition-transform duration-75"
                      />
                      <div className="relative flex h-24 w-24 flex-col items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-xl shadow-rose-500/30">
                        <Mic className="h-8 w-8" />
                        <span className="mt-1 text-[10px] font-bold uppercase">
                          {speechDetected ? 'Hearing' : 'Speak'}
                        </span>
                      </div>
                    </div>
                  )}

                  {(phase === 'transcribing' || phase === 'generating') && (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white/10 ring-2 ring-emerald-400/40">
                      <Loader2 className="h-10 w-10 animate-spin text-emerald-400" />
                    </div>
                  )}
                </div>

                {/* Live Question Subtitle Card */}
                {activeQuestion && phase !== 'ringing' && phase !== 'generating' && (
                  <div className="mt-4 w-full max-w-xl rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-xs">
                    <div className="mb-1.5 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-300">
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>
                        Question {currentIdx + 1} of {questions.length} ·{' '}
                        {activeQuestion.labelEnglish}
                      </span>
                    </div>
                    {(settings.displayLang === 'both' ||
                      settings.displayLang === 'telugu') && (
                      <p className="font-telugu text-lg leading-relaxed font-semibold text-white sm:text-xl">
                        “{activeQuestion.textTelugu}”
                      </p>
                    )}
                    {(settings.displayLang === 'both' ||
                      settings.displayLang === 'english') && (
                      <p className="mt-2 text-xs text-slate-300 sm:text-sm">
                        {activeQuestion.textEnglish}
                      </p>
                    )}
                  </div>
                )}

                <p className="mt-4 text-xs font-medium text-slate-300">
                  {statusNote}
                </p>

                {/* Live Action Controls */}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {phase === 'listening' && (
                    <button
                      type="button"
                      onClick={handleDoneSpeaking}
                      className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400"
                    >
                      <span className="font-telugu">పూర్తయింది</span>
                      <span>· Done Speaking</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleHangUp}
                    className="inline-flex items-center gap-2 rounded-2xl bg-rose-600/90 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-600"
                  >
                    <PhoneOff className="h-4 w-4" />
                    <span>End Call</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {errorMsg && (
            <div className="relative mt-6 flex items-center gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-left text-xs text-rose-100">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
              <span>{errorMsg}</span>
            </div>
          )}
        </section>
      )}

      {/* Newly Generated Feedback Card right after call completion */}
      {phase === 'completed' && createdCard && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              <div>
                <h2 className="text-sm font-bold text-emerald-950 sm:text-base">
                  Call Completed · Feedback Card Ready!
                </h2>
                <p className="text-xs text-emerald-700">
                  Click the <strong>Q &amp; A</strong> button on the card below to inspect every
                  question, Telugu answer, and voice recording.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPhase('idle');
                  setCreatedCard(null);
                  setCompletedAnswers([]);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Call
              </button>
            </div>
          </div>

          <FeedbackCard
            card={createdCard}
            displayLang={settings.displayLang}
            defaultExpanded={true}
            highlightNew={true}
          />
        </div>
      )}
    </div>
  );
}
