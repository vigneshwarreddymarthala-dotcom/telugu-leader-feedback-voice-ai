import { PhoneCall, ShieldCheck, Settings, Sparkles } from 'lucide-react';

interface HeaderProps {
  activeTab: 'call' | 'admin';
  onTabChange: (tab: 'call' | 'admin') => void;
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
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs sm:h-10 sm:w-10">
            <PhoneCall className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-lg">
                PrajaVoice AI
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <Sparkles className="h-2.5 w-2.5" />
                తెలుగు
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {activeTab === 'call' ? 'Citizen Voice Call' : 'Admin Panel'} ·{' '}
              {voiceProviderLabel}
            </p>
          </div>
        </div>

        {/* Desktop Nav Pills (mobile uses fixed bottom bar) */}
        <div className="flex items-center gap-2">
          <nav className="hidden rounded-xl bg-slate-100 p-1 sm:flex">
            <button
              type="button"
              onClick={() => onTabChange('call')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all ${
                activeTab === 'call'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Citizen Call</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange('admin')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all ${
                activeTab === 'admin'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin Panel</span>
              {cardsCount > 0 && (
                <span className="ml-0.5 rounded-full bg-emerald-500 px-1.5 py-0.2 text-[11px] font-bold text-white">
                  {cardsCount}
                </span>
              )}
            </button>
          </nav>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Voice & Language Settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition active:scale-95 hover:bg-slate-50 hover:text-slate-900"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
