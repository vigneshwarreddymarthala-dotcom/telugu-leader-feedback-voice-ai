import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  ListChecks,
  Share2,
  MapPin,
  Lock,
  PhoneCall,
  CheckCircle2,
  History,
  Inbox,
} from 'lucide-react';
import { Header } from './components/Header';
import { ProfileBar } from './components/ProfileBar';
import { CallInterface } from './components/CallInterface';
import { FeedbackCard } from './components/FeedbackCard';
import { FeedbackDashboard } from './components/FeedbackDashboard';
import { SettingsModal } from './components/SettingsModal';
import type {
  CallerProfile,
  FeedbackCardRecord,
  InterviewLanguageCode,
  LanguageOption,
  QuestionTemplate,
  RegionLeader,
  VoiceSettings,
} from './types';

const SETTINGS_STORAGE_KEY = 'prajavoice_settings_v1';
const CITIZEN_HISTORY_KEY = 'prajavoice_citizen_history_v1';
const CITIZEN_PROFILE_KEY = 'prajavoice_citizen_profile_v1';

const FALLBACK_REGIONS: RegionLeader[] = [
  {
    id: 'reg-kadapa-ysrcp',
    regionName: 'Kadapa',
    regionLocal: 'కడప',
    leaderName: 'S. B. Amzath Basha',
    leaderLocal: 'ఎస్.బి. అంజాద్ బాషా',
    party: 'YSRCP',
  },
  {
    id: 'reg-anantapur-ysrcp',
    regionName: 'Anantapur',
    regionLocal: 'అనంతపురం',
    leaderName: 'Anantha Venkatarami Reddy',
    leaderLocal: 'అనంత వెంకటరామిరెడ్డి',
    party: 'YSRCP',
  },
  {
    id: 'reg-nellore-ysrcp',
    regionName: 'Nellore',
    regionLocal: 'నెల్లూరు',
    leaderName: 'Md. Khaleel Ahmed',
    leaderLocal: 'మహమ్మద్ ఖలీల్ అహ్మద్',
    party: 'YSRCP',
  },
  {
    id: 'reg-badvel-ysrcp',
    regionName: 'Badvel',
    regionLocal: 'బద్వేల్',
    leaderName: 'Dasari Sudha',
    leaderLocal: 'దాసరి సుధ',
    party: 'YSRCP',
  },
];

const DEFAULT_SETTINGS: VoiceSettings = {
  provider: 'google',
  voiceGender: 'female',
  elevenLabsApiKey: '',
  elevenLabsVoiceId: '21m00Tcm4TlvDq8ikWAM',
  displayLang: 'telugu',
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

function getAccountHistoryKey(profile: CallerProfile): string {
  const cleanName = (profile.name || 'guest').trim().toLowerCase().replace(/\s+/g, '_');
  const cleanArea = (profile.area || 'ap').trim().toLowerCase().replace(/\s+/g, '_');
  return `${CITIZEN_HISTORY_KEY}_${cleanName}_${cleanArea}`;
}

function loadCitizenHistory(profile: CallerProfile): FeedbackCardRecord[] {
  if (!profile.name?.trim()) return [];
  try {
    const raw = localStorage.getItem(getAccountHistoryKey(profile));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedProfile(initialArea?: string, initialLeader?: string): CallerProfile {
  let base: CallerProfile = {
    id: 'citizen-local',
    name: '',
    area: FALLBACK_REGIONS[0].regionName,
    phone: '',
    leaderName: FALLBACK_REGIONS[0].leaderName,
  };
  try {
    const raw = localStorage.getItem(CITIZEN_PROFILE_KEY);
    if (raw) {
      base = { ...base, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  if (initialArea) base.area = initialArea;
  if (initialLeader) base.leaderName = initialLeader;
  return base;
}

function parseRoute(): {
  isAdminRoute: boolean;
  adminToken: string;
  initialArea?: string;
  initialLeader?: string;
} {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  const match = pathname.match(/^\/admin\/([^/]+)$/);
  if (match) {
    return { isAdminRoute: true, adminToken: decodeURIComponent(match[1]) };
  }
  if (pathname === '/admin') {
    return { isAdminRoute: true, adminToken: params.get('key') || '' };
  }

  return {
    isAdminRoute: false,
    adminToken: '',
    initialArea: params.get('area') || undefined,
    initialLeader: params.get('leader') || undefined,
  };
}

export function App() {
  const route = parseRoute();
  const [adminAuthorized, setAdminAuthorized] = useState<boolean | null>(
    route.isAdminRoute ? null : false
  );
  const [adminSubTab, setAdminSubTab] = useState<
    'feedback' | 'locations' | 'questions'
  >('feedback');
  const [citizenTab, setCitizenTab] = useState<'call' | 'history'>('call');
  const [profile, setProfile] = useState<CallerProfile>(() =>
    loadSavedProfile(route.initialArea, route.initialLeader)
  );
  const [profileEntered, setProfileEntered] = useState<boolean>(() => {
    const saved = loadSavedProfile(route.initialArea, route.initialLeader);
    return Boolean(saved.name && saved.name.trim().length > 0);
  });
  const [myHistory, setMyHistory] = useState<FeedbackCardRecord[]>(() =>
    loadCitizenHistory(loadSavedProfile(route.initialArea, route.initialLeader))
  );
  const [settings, setSettings] = useState<VoiceSettings>(loadInitialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cards, setCards] = useState<FeedbackCardRecord[]>([]);
  const [interviewLanguage, setInterviewLanguage] =
    useState<InterviewLanguageCode>('te-IN');
  const [supportedLanguages, setSupportedLanguages] = useState<LanguageOption[]>(
    []
  );
  const [regions, setRegions] = useState<RegionLeader[]>(FALLBACK_REGIONS);
  const [questionTemplates, setQuestionTemplates] = useState<QuestionTemplate[]>(
    []
  );
  const [loadingCards, setLoadingCards] = useState(true);
  const [refreshingCards, setRefreshingCards] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const handleProfileChange = (next: CallerProfile) => {
    const accountProfile: CallerProfile = {
      ...next,
      id: `citizen_${Date.now()}`,
    };
    setProfile(accountProfile);
    setMyHistory(loadCitizenHistory(accountProfile));
    setCitizenTab('call');
    setProfileEntered(true);
    try {
      localStorage.setItem(CITIZEN_PROFILE_KEY, JSON.stringify(accountProfile));
    } catch {
      // ignore
    }
  };

  const handleCitizenLogout = () => {
    const freshProfile: CallerProfile = {
      id: 'citizen-new',
      name: '',
      area: regions[0]?.regionName || FALLBACK_REGIONS[0].regionName,
      phone: '',
      leaderName: regions[0]?.leaderName || FALLBACK_REGIONS[0].leaderName,
      party: regions[0]?.party || FALLBACK_REGIONS[0].party,
    };
    setProfile(freshProfile);
    setMyHistory([]);
    setCitizenTab('call');
    setProfileEntered(false);
    try {
      localStorage.removeItem(CITIZEN_PROFILE_KEY);
    } catch {
      // ignore
    }
  };

  const handleSettingsChange = (next: VoiceSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleCitizenCardCreated = (card: FeedbackCardRecord) => {
    setMyHistory((prev) => {
      const next = [card, ...prev.filter((c) => c.id !== card.id)].slice(0, 30);
      try {
        localStorage.setItem(getAccountHistoryKey(profile), JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const loadAppData = useCallback(async () => {
    try {
      const qRes = await fetch('/api/admin/questions');
      if (qRes.ok) {
        const qData = await qRes.json();
        if (qData.language) setInterviewLanguage(qData.language);
        if (Array.isArray(qData.templates)) setQuestionTemplates(qData.templates);
        if (Array.isArray(qData.supportedLanguages)) {
          setSupportedLanguages(qData.supportedLanguages);
        }
        if (Array.isArray(qData.regions) && qData.regions.length > 0) {
          const liveRegions = qData.regions as RegionLeader[];
          setRegions(liveRegions);
          // Sync leader name, and auto-replace any deleted old region from localStorage
          setProfile((prev) => {
            const matched = liveRegions.find(
              (r) =>
                r.regionName.toLowerCase() === prev.area.toLowerCase() ||
                r.leaderName.toLowerCase() === prev.leaderName.toLowerCase()
            );
            if (matched) {
              if (!route.initialLeader) {
                return {
                  ...prev,
                  area: matched.regionName,
                  leaderName: matched.leaderName,
                  party: matched.party,
                };
              }
              return prev;
            }
            if (!route.initialArea && !route.initialLeader) {
              return {
                ...prev,
                area: liveRegions[0].regionName,
                leaderName: liveRegions[0].leaderName,
                party: liveRegions[0].party,
              };
            }
            return prev;
          });
        }
      }

      if (route.isAdminRoute) {
        setLoadingCards(true);
        const verifyRes = await fetch('/api/admin/verify', {
          headers: { 'x-admin-token': route.adminToken },
        });
        if (!verifyRes.ok) {
          setAdminAuthorized(false);
          setLoadingCards(false);
          return;
        }
        setAdminAuthorized(true);

        const cardsRes = await fetch('/api/feedback', {
          headers: { 'x-admin-token': route.adminToken },
        });
        if (cardsRes.ok) {
          const data = await cardsRes.json();
          setCards(Array.isArray(data.cards) ? data.cards : []);
        }
        setLoadingCards(false);
      } else {
        setLoadingCards(false);
      }
    } catch {
      setLoadingCards(false);
      if (route.isAdminRoute) setAdminAuthorized(false);
    }
  }, [route.isAdminRoute, route.adminToken, route.initialLeader]);

  useEffect(() => {
    loadAppData();
  }, [loadAppData]);

  const handleAdminRefresh = async () => {
    if (!route.isAdminRoute) return;
    setRefreshingCards(true);
    try {
      const [cardsRes, qRes] = await Promise.all([
        fetch('/api/feedback', {
          headers: { 'x-admin-token': route.adminToken },
        }),
        fetch('/api/admin/questions'),
      ]);
      if (cardsRes.ok) {
        const data = await cardsRes.json();
        setCards(Array.isArray(data.cards) ? data.cards : []);
      }
      if (qRes.ok) {
        const qData = await qRes.json();
        if (qData.language) setInterviewLanguage(qData.language);
        if (Array.isArray(qData.templates)) setQuestionTemplates(qData.templates);
        if (Array.isArray(qData.regions) && qData.regions.length > 0) {
          setRegions(qData.regions);
        }
      }
    } finally {
      setRefreshingCards(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    try {
      await fetch(`/api/feedback/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': route.adminToken },
      });
    } catch {
      // ignore
    }
  };

  const handleCopyCitizenLink = (area?: string, leader?: string) => {
    const url = new URL(window.location.origin + '/');
    if (area) url.searchParams.set('area', area);
    if (leader) url.searchParams.set('leader', leader);
    const link = url.toString();
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopyToast(
      leader
        ? `Copied citizen link for ${leader}!`
        : 'Copied public Citizen Call link!'
    );
    setTimeout(() => setCopyToast(null), 2800);
  };

  const activeLangObj = supportedLanguages.find(
    (l) => l.code === interviewLanguage
  );
  const languageLabel = activeLangObj
    ? activeLangObj.nameNative
    : 'తెలుగు';

  // Restricted Admin Route with invalid/missing secret key
  if (route.isAdminRoute && adminAuthorized === false) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-lg font-extrabold text-slate-900">
            Private Admin Panel
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            This page requires the private Admin link. Citizens can use the public
            voice call link instead.
          </p>
          <a
            href="/"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <PhoneCall className="h-4 w-4" />
            Go to Citizen Voice Call
          </a>
        </div>
      </div>
    );
  }

  if (route.isAdminRoute && adminAuthorized === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
        Verifying Admin access...
      </div>
    );
  }

  // PRIVATE ADMIN PORTAL (/admin/<key>)
  if (route.isAdminRoute && adminAuthorized) {
    return (
      <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 sm:pb-10">
        <Header
          mode="admin"
          languageLabel={languageLabel}
          onOpenSettings={() => setSettingsOpen(true)}
          onCopyCitizenLink={() => handleCopyCitizenLink()}
          onRefresh={handleAdminRefresh}
          refreshing={refreshingCards}
        />

        {copyToast && (
          <div className="mx-auto mt-3 max-w-5xl px-4 sm:px-6">
            <div className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{copyToast}</span>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-5xl px-4 py-3.5 sm:px-6 sm:py-6">
          <FeedbackDashboard
            cards={cards}
            loading={loadingCards}
            displayLang={settings.displayLang}
            onDisplayLangChange={(lang) =>
              handleSettingsChange({ ...settings, displayLang: lang })
            }
            adminToken={route.adminToken}
            interviewLanguage={interviewLanguage}
            supportedLanguages={supportedLanguages}
            regions={regions}
            adminSubTab={adminSubTab}
            onAdminSubTabChange={setAdminSubTab}
            questionTemplates={questionTemplates}
            onConfigSaved={(lang, tpls) => {
              setInterviewLanguage(lang);
              setQuestionTemplates(tpls);
            }}
            onRegionsSaved={setRegions}
            onDeleteCard={handleDeleteCard}
            onCopyCitizenLink={handleCopyCitizenLink}
          />
        </main>

        {/* Admin Mobile Bottom Bar (Feedback, Locations, Questions, Share) */}
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => setAdminSubTab('feedback')}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                adminSubTab === 'feedback'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
              <span>Feedback</span>
              {cards.length > 0 && (
                <span className="absolute top-1 right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-extrabold text-white">
                  {cards.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAdminSubTab('locations')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                adminSubTab === 'locations'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500'
              }`}
            >
              <MapPin className="h-5 w-5" />
              <span>Locations</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSubTab('questions')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                adminSubTab === 'questions'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500'
              }`}
            >
              <ListChecks className="h-5 w-5" />
              <span>Questions</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopyCitizenLink()}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-emerald-700 active:bg-emerald-50"
            >
              <Share2 className="h-5 w-5" />
              <span>Share</span>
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

  // PUBLIC CITIZEN PORTAL (Step 1: Save Profile -> Step 2: Ring Call + My History)
  if (!profileEntered) {
    return (
      <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
        <Header
          mode="citizen"
          languageLabel={languageLabel}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
          <ProfileBar
            key={`${profile.area}-${profile.leaderName}`}
            mode="onboarding"
            profile={profile}
            regions={regions}
            onSaveProfile={handleProfileChange}
          />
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

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 sm:pb-10">
      <Header
        mode="citizen"
        languageLabel={languageLabel}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-2xl px-4 py-3.5 sm:px-6 sm:py-6">
        <div className="mb-4 hidden grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1 sm:grid">
          <button
            type="button"
            onClick={() => setCitizenTab('call')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
              citizenTab === 'call'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PhoneCall className="h-4 w-4 text-emerald-600" />
            <span>Ring AI Call</span>
          </button>
          <button
            type="button"
            onClick={() => setCitizenTab('history')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
              citizenTab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="h-4 w-4 text-indigo-600" />
            <span>My Feedback History ({myHistory.length})</span>
          </button>
        </div>

        <div className="space-y-3.5">
          <ProfileBar
            mode="compact"
            profile={profile}
            regions={regions}
            onSaveProfile={handleProfileChange}
            onLogout={handleCitizenLogout}
            disabled={callActive}
          />

          {citizenTab === 'call' ? (
            <CallInterface
              profile={profile}
              settings={settings}
              interviewLanguage={interviewLanguage}
              questionTemplates={questionTemplates}
              onCardCreated={handleCitizenCardCreated}
              onCallActiveChange={setCallActive}
            />
          ) : (
            <div className="space-y-4">
              <h2 className="font-telugu text-base font-bold text-slate-900">
                My Feedback History · నా ఫీడ్‌బ్యాక్ ({myHistory.length})
              </h2>

              {myHistory.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Inbox className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">
                    No Calls Recorded Yet
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-slate-500">
                    Enter your name, pick your location, and tap Ring to record
                    your voice feedback.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCitizenTab('call')}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                  >
                    <PhoneCall className="h-4 w-4" />
                    Go to Ring Call
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {myHistory.map((card) => (
                    <FeedbackCard
                      key={card.id}
                      card={card}
                      displayLang={settings.displayLang}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Citizen Mobile Bottom Bar (Telugu + English labels) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setCitizenTab('call')}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs font-bold transition ${
              citizenTab === 'call'
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-slate-500'
            }`}
          >
            <PhoneCall className="h-5 w-5" />
            <span className="font-telugu">కాల్ · Ring</span>
          </button>

          <button
            type="button"
            onClick={() => setCitizenTab('history')}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs font-bold transition ${
              citizenTab === 'history'
                ? 'bg-slate-900 text-white'
                : 'text-slate-500'
            }`}
          >
            <History className="h-5 w-5" />
            <span className="font-telugu">నా ఫీడ్‌బ్యాక్ · History</span>
            {myHistory.length > 0 && (
              <span className="absolute top-1.5 right-6 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-extrabold text-white">
                {myHistory.length}
              </span>
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
