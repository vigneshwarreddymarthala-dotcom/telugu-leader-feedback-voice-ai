import { PhoneCall, ShieldCheck, Settings, Sparkles, Share2, Check } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  mode: 'citizen' | 'admin';
  onOpenSettings: () => void;
  voiceProviderLabel: string;
  onCopyCitizenLink?: () => void;
}

export function Header({
  mode,
  onOpenSettings,
  voiceProviderLabel,
  onCopyCitizenLink,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyCitizenLink?.();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-xs sm:h-10 sm:w-10 ${
              mode === 'admin'
                ? 'bg-slate-900'
                : 'bg-gradient-to-br from-emerald-500 to-teal-600'
            }`}
          >
            {mode === 'admin' ? (
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            ) : (
              <PhoneCall className="h-4 w-4 sm:h-5 sm:w-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-lg">
                PrajaVoice AI
              </h1>
              {mode === 'admin' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  ADMIN PANEL
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <Sparkles className="h-2.5 w-2.5" />
                  తెలుగు Voice
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              {mode === 'admin'
                ? 'Private Admin Dashboard'
                : `Local Leader Voice Feedback · ${voiceProviderLabel}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'admin' && onCopyCitizenLink && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 hover:bg-emerald-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Share Citizen Link</span>
                  <span className="sm:hidden">Share</span>
                </>
              )}
            </button>
          )}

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
