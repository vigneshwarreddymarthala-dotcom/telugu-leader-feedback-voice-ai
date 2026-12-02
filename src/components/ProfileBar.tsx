import { useState } from 'react';
import { User, MapPin, Phone, Award, Edit3, Check, ChevronDown } from 'lucide-react';
import type { CallerProfile } from '../types';
import { DEFAULT_PROFILES } from '../data/profiles';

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
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CallerProfile>(profile);

  const handleSelectPreset = (id: string) => {
    const found = DEFAULT_PROFILES.find((p) => p.id === id);
    if (found) {
      onChangeProfile(found);
      setDraft(found);
      setEditing(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeProfile({
      ...draft,
      id: draft.id || `custom-${Date.now()}`,
    });
    setEditing(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-700 ring-1 ring-indigo-200/70">
            <User className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Caller Profile
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200/70">
                AI will also confirm on call
              </span>
            </div>
            <h2 className="font-telugu text-sm font-bold text-slate-900 sm:text-base">
              {profile.name}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              disabled={disabled}
              value={
                DEFAULT_PROFILES.some((p) => p.id === profile.id)
                  ? profile.id
                  : 'custom'
              }
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
            >
              {DEFAULT_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              {!DEFAULT_PROFILES.some((p) => p.id === profile.id) && (
                <option value="custom">Custom Profile</option>
              )}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setDraft(profile);
              setEditing((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{editing ? 'Close' : 'Edit'}</span>
          </button>
        </div>
      </div>

      {!editing ? (
        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 sm:grid-cols-3">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="font-telugu truncate">{profile.area}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{profile.phone}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="font-telugu truncate">
              Leader: <strong className="text-slate-800">{profile.leaderName}</strong>
            </span>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Caller Name (పేరు)
            </label>
            <input
              type="text"
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Area / Ward (ప్రాంతం)
            </label>
            <input
              type="text"
              required
              value={draft.area}
              onChange={(e) => setDraft({ ...draft, area: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Phone Number
            </label>
            <input
              type="text"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Local Leader Name (స్థానిక నాయకుడు)
            </label>
            <input
              type="text"
              required
              value={draft.leaderName}
              onChange={(e) => setDraft({ ...draft, leaderName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Check className="h-3.5 w-3.5" />
              Save Profile
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
