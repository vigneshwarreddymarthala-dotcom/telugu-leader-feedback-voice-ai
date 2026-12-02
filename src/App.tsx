import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { ProfileBar } from './components/ProfileBar';
import { CallInterface } from './components/CallInterface';
import { FeedbackDashboard } from './components/FeedbackDashboard';
import { SettingsModal } from './components/SettingsModal';
import { DEFAULT_PROFILES } from './data/profiles';
import type { CallerProfile, FeedbackCardRecord, VoiceSettings } from './types';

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
  const [activeTab, setActiveTab] = useState<'call' | 'cards'>('call');
  const [profile, setProfile] = useState<CallerProfile>(DEFAULT_PROFILES[0]);
  const [settings, setSettings] = useState<VoiceSettings>(loadInitialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cards, setCards] = useState<FeedbackCardRecord[]>([]);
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

  const fetchCards = useCallback(async () => {
    try {
      setLoadingCards(true);
      const res = await fetch('/api/feedback');
      if (res.ok) {
        const data = await res.json();
        setCards(Array.isArray(data.cards) ? data.cards : []);
      }
    } catch {
      // keep existing state
    } finally {
      setLoadingCards(false);
    }
  }, []);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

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
      : 'Google Cloud Telugu TTS';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cardsCount={cards.length}
        onOpenSettings={() => setSettingsOpen(true)}
        voiceProviderLabel={voiceProviderLabel}
      />

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'call' ? (
          <div className="space-y-5">
            <ProfileBar
              profile={profile}
              onChangeProfile={setProfile}
              disabled={callActive}
            />
            <CallInterface
              profile={profile}
              settings={settings}
              onCardCreated={handleCardCreated}
              onViewAllCards={() => setActiveTab('cards')}
              onCallActiveChange={setCallActive}
            />
          </div>
        ) : (
          <FeedbackDashboard
            cards={cards}
            loading={loadingCards}
            displayLang={settings.displayLang}
            onDeleteCard={handleDeleteCard}
            onStartNewCall={() => setActiveTab('call')}
          />
        )}
      </main>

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
