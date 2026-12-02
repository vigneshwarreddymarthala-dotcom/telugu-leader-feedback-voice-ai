import { PhoneCall, LayoutGrid, Settings, Sparkles } from 'lucide-react';

interface HeaderProps {
  activeTab: 'call' | 'cards';
  onTabChange: (tab: 'call' | 'cards') => void;
  cardsCount: number;
  onOpenSettings: () => void;
  voiceProviderLabel: string;
}

export function Header({
  activeTab,
  onTabChange,
  cardsCount,
  onOpenSettings,
  voiceProviderLabel,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/20">
            <PhoneCall className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                PrajaVoice AI
              </h1>
              <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
                <Sparkles className="h-3 w-3" />
                తెలుగు Voice
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Local Leader Voice Feedback · {voiceProviderLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <nav className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onTabChange('call')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === 'call'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Voice Call</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange('cards')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === 'cards'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Feedback Cards</span>
              {cardsCount > 0 && (
                <span className="ml-0.5 rounded-full bg-emerald-600 px-1.5 py-0.2 text-[11px] font-bold text-white">
                  {cardsCount}
                </span>
              )}
            </button>
          </nav>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Voice & Language Settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
