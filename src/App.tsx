import { useCallback, useEffect, useState } from 'react';
import { PhoneCall, ShieldCheck, ListChecks, Settings } from 'lucide-react';
import { Header } from './components/Header';
import { ProfileBar } from './components/ProfileBar';
import { CallInterface } from './components/CallInterface';
import { FeedbackDashboard } from './components/FeedbackDashboard';
import { SettingsModal } from './components/SettingsModal';
import { DEFAULT_PROFILES } from './data/profiles';
import type {
  CallerProfile,
  FeedbackCardRecord,
  QuestionTemplate,
  VoiceSettings,
} from './types';

const SETTINGS_STORAGE_KEY = 'prajavoice_settings_v1';

const DEFAULT_SETTINGS: VoiceSettings = {
  provider: 'google',
  voiceGender: 'female',
  elevenLabsApiKey: '',
  elevenLabsVoiceId: '21m00Tcm4TlvDq8ikWAM',
  displayLang: 'both',
  autoAdvance: true,
};

function loadInitialSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<'call' | 'admin'>('call');
  const [adminSubTab, setAdminSubTab] = useState<'feedback' | 'questions'>(
    'feedback'
  );
  const [profile, setProfile] = useState<CallerProfile>(DEFAULT_PROFILES[0]);
  const [settings, setSettings] = useState<VoiceSettings>(loadInitialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cards, setCards] = useState<FeedbackCardRecord[]>([]);
  const [questionTemplates, setQuestionTemplates] = useState<QuestionTemplate[]>(
    []
  );
  const [loadingCards, setLoadingCards] = useState(true);
  const [callActive, setCallActive] = useState(false);

  const handleSettingsChange = (next: VoiceSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const fetchInitialData = useCallback(async () => {
    try {
      setLoadingCards(true);
      const [cardsRes, qRes] = await Promise.all([
        fetch('/api/feedback'),
        fetch('/api/admin/questions'),
      ]);
      if (cardsRes.ok) {
        const data = await cardsRes.json();
        setCards(Array.isArray(data.cards) ? data.cards : []);
      }
      if (qRes.ok) {
        const qData = await qRes.json();
        setQuestionTemplates(Array.isArray(qData.templates) ? qData.templates : []);
      }
    } catch {
      // keep existing state
    } finally {
      setLoadingCards(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const handleCardCreated = (card: FeedbackCardRecord) => {
    setCards((prev) => [card, ...prev.filter((c) => c.id !== card.id)]);
  };

  const handleDeleteCard = async (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    try {
      await fetch(`/api/feedback/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {
      // ignore
    }
  };

  const voiceProviderLabel =
    settings.provider === 'elevenlabs' && settings.elevenLabsApiKey
      ? 'ElevenLabs Telugu'
      : 'Google Cloud Telugu';

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 sm:pb-10">
      <Header
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        cardsCount={cards.length}
        onOpenSettings={() => setSettingsOpen(true)}
        voiceProviderLabel={voiceProviderLabel}
      />

      <main className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-7">
        {activeTab === 'call' ? (
          <div className="space-y-4">
            <ProfileBar
              profile={profile}
              onChangeProfile={setProfile}
              disabled={callActive}
            />
            <CallInterface
              profile={profile}
              settings={settings}
              questionTemplates={questionTemplates}
              onCardCreated={handleCardCreated}
              onViewAllCards={() => {
                setActiveTab('admin');
                setAdminSubTab('feedback');
              }}
              onCallActiveChange={setCallActive}
            />
          </div>
        ) : (
          <FeedbackDashboard
            cards={cards}
            loading={loadingCards}
            displayLang={settings.displayLang}
            adminSubTab={adminSubTab}
            onAdminSubTabChange={setAdminSubTab}
            questionTemplates={questionTemplates}
            onQuestionTemplatesSaved={setQuestionTemplates}
            onDeleteCard={handleDeleteCard}
            onStartNewCall={() => setActiveTab('call')}
          />
        )}
      </main>

      {/* Mobile-First Fixed Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('call')}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
              activeTab === 'call'
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-slate-500'
            }`}
          >
            <PhoneCall className="h-5 w-5" />
            <span>Call</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              setAdminSubTab('feedback');
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
              activeTab === 'admin' && adminSubTab === 'feedback'
                ? 'bg-slate-900 text-white'
                : 'text-slate-500'
            }`}
          >
            <ShieldCheck className="h-5 w-5" />
            <span>Admin</span>
            {cards.length > 0 && (
              <span className="absolute top-1 right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-extrabold text-white">
                {cards.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              setAdminSubTab('questions');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
              activeTab === 'admin' && adminSubTab === 'questions'
                ? 'bg-slate-900 text-white'
                : 'text-slate-500'
            }`}
          >
            <ListChecks className="h-5 w-5" />
            <span>Questions</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-slate-500 transition active:bg-slate-100"
          >
            <Settings className="h-5 w-5" />
            <span>Voice</span>
          </button>
        </div>
      </nav>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={handleSettingsChange}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
