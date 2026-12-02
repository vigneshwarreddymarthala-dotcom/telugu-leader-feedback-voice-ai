import { useState } from 'react';
import { User, MapPin, Award, Edit3, Check, ChevronDown } from 'lucide-react';
import type { CallerProfile } from '../types';
import { DEFAULT_PROFILES, LOCATION_OPTIONS } from '../data/profiles';

interface ProfileBarProps {
  profile: CallerProfile;
  onChangeProfile: (profile: CallerProfile) => void;
  disabled?: boolean;
}

export function ProfileBar({
  profile,
  onChangeProfile,
  disabled = false,
}: ProfileBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<CallerProfile>(profile);

  const handleSelectPreset = (id: string) => {
    const found = DEFAULT_PROFILES.find((p) => p.id === id);
    if (found) {
      onChangeProfile(found);
      setDraft(found);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeProfile({
      ...draft,
      id: draft.id || `custom-${Date.now()}`,
    });
    setExpanded(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-telugu truncate text-sm font-bold text-slate-900">
              {profile.name}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
              <span className="font-telugu inline-flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                {profile.area}
              </span>
              <span className="font-telugu inline-flex items-center gap-1 truncate text-emerald-700">
                <Award className="h-3 w-3 shrink-0 text-emerald-600" />
                <strong className="font-semibold">{profile.leaderName}</strong>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setDraft(profile);
            setExpanded((prev) => !prev);
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition active:scale-95 hover:bg-slate-100 disabled:opacity-50"
        >
          <Edit3 className="h-3.5 w-3.5" />
          <span>{expanded ? 'Close' : 'Change'}</span>
        </button>
      </div>

      {expanded && (
        <div className="mt-3.5 space-y-3 border-t border-slate-100 pt-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Quick Switch Sample Citizen Profile
            </label>
            <div className="relative">
              <select
                disabled={disabled}
                value={
                  DEFAULT_PROFILES.some((p) => p.id === profile.id)
                    ? profile.id
                    : 'custom'
                }
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="font-telugu w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-3 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
              >
                {DEFAULT_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.area}
                  </option>
                ))}
                {!DEFAULT_PROFILES.some((p) => p.id === profile.id) && (
                  <option value="custom">Custom Profile</option>
                )}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Your Name (పేరు)
              </label>
              <input
                type="text"
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Location / District (ప్రాంతం)
              </label>
              <select
                value={
                  LOCATION_OPTIONS.includes(draft.area) ? draft.area : '__custom__'
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') return;
                  const matchingProfile = DEFAULT_PROFILES.find(
                    (p) => p.area === val
                  );
                  setDraft({
                    ...draft,
                    area: val,
                    leaderName: matchingProfile
                      ? matchingProfile.leaderName
                      : draft.leaderName,
                  });
                }}
                className="font-telugu mb-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
              >
                {LOCATION_OPTIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
                {!LOCATION_OPTIONS.includes(draft.area) && (
                  <option value="__custom__">Custom Location</option>
                )}
              </select>
              <input
                type="text"
                required
                placeholder="Or type custom location..."
                value={draft.area}
                onChange={(e) => setDraft({ ...draft, area: e.target.value })}
                className="font-telugu w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Phone Number
              </label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Local Leader Name (స్థానిక నాయకుడు)
              </label>
              <input
                type="text"
                required
                value={draft.leaderName}
                onChange={(e) =>
                  setDraft({ ...draft, leaderName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 sm:w-auto"
              >
                <Check className="h-4 w-4" />
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
