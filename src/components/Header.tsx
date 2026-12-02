import {
  PhoneCall,
  ShieldCheck,
  Settings,
  Sparkles,
  Share2,
  Check,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  mode: 'citizen' | 'admin';
  languageLabel?: string;
  onOpenSettings: () => void;
  onCopyCitizenLink?: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function Header({
  mode,
  languageLabel = 'తెలుగు',
  onOpenSettings,
  onCopyCitizenLink,
  onRefresh,
  refreshing = false,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyCitizenLink?.();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md ${
        mode === 'admin'
          ? 'border-slate-800/80 bg-slate-950/95 text-white'
          : 'border-slate-200/80 bg-white/95 text-slate-900'
      }`}
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-xs ${
              mode === 'admin'
                ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/20'
                : 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
            }`}
          >
            {mode === 'admin' ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <PhoneCall className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1
                className={`text-sm font-extrabold tracking-tight sm:text-base ${
                  mode === 'admin' ? 'text-white' : 'text-slate-900'
                }`}
              >
                PrajaVoice AI
              </h1>
              {mode === 'admin' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  COMMAND
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <Sparkles className="h-2.5 w-2.5" />
                  {languageLabel}
                </span>
              )}
            </div>
            <p
              className={`text-[11px] ${
                mode === 'admin' ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {mode === 'admin'
                ? 'YSRCP Leader Feedback Intelligence'
                : 'Local Leader Voice Feedback'}
            </p>
          </div>
        </div>

        {/* Admin Actions (clean compact controls on mobile & desktop) */}
        {mode === 'admin' && (
          <div className="flex items-center gap-1.5 sm:gap-2">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                title="Refresh live citizen feedback"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 active:scale-95 disabled:opacity-50 sm:h-9 sm:w-auto sm:gap-1.5 sm:px-3 sm:text-xs sm:font-semibold"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-emerald-400' : ''}`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}

            {onCopyCitizenLink && (
              <button
                type="button"
                onClick={handleCopy}
                className="hidden items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xs transition hover:bg-emerald-400 sm:inline-flex"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share Link</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              title="Voice & Language Settings"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 active:scale-95 sm:h-9 sm:w-9"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
