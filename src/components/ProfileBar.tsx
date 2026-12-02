import { useMemo, useState } from 'react';
import {
  User,
  MapPin,
  Award,
  ArrowRight,
  LogOut,
  PhoneCall,
  CheckCircle2,
  ShieldCheck,
  Search,
  X,
} from 'lucide-react';
import type { CallerProfile, RegionLeader } from '../types';

interface ProfileBarProps {
  profile: CallerProfile;
  regions: RegionLeader[];
  onSaveProfile: (profile: CallerProfile) => void;
  mode: 'onboarding' | 'compact';
  onLogout?: () => void;
  disabled?: boolean;
}

export function ProfileBar({
  profile,
  regions,
  onSaveProfile,
  mode,
  onLogout,
  disabled = false,
}: ProfileBarProps) {
  const uniqueLocations = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of regions) {
      if (!map.has(r.regionName)) {
        map.set(r.regionName, r.regionLocal || '');
      }
    }
    return Array.from(map.entries()).map(([regionName, regionLocal]) => ({
      regionName,
      regionLocal,
    }));
  }, [regions]);

  const [name, setName] = useState(profile.name);
  const [locationQuery, setLocationQuery] = useState('');
  const [area, setArea] = useState(
    profile.area || uniqueLocations[0]?.regionName || ''
  );

  const filteredLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    if (!q) return uniqueLocations;
    return uniqueLocations.filter((loc) => {
      if (
        loc.regionName.toLowerCase().includes(q) ||
        loc.regionLocal.toLowerCase().includes(q)
      ) {
        return true;
      }
      // Also match if citizen types their leader's name
      return regions.some(
        (r) =>
          r.regionName === loc.regionName &&
          (r.leaderName.toLowerCase().includes(q) ||
            (r.leaderLocal || '').toLowerCase().includes(q))
      );
    });
  }, [uniqueLocations, regions, locationQuery]);

  const leadersInArea = useMemo(() => {
    const list = regions.filter((r) => r.regionName === area);
    return list.length > 0 ? list : regions;
  }, [regions, area]);

  const [leaderName, setLeaderName] = useState(
    profile.leaderName || leadersInArea[0]?.leaderName || ''
  );

  const selectedLeaderObj =
    leadersInArea.find((r) => r.leaderName === leaderName) || leadersInArea[0];

  const handleSelectRegion = (regionName: string) => {
    setArea(regionName);
    const matching = regions.filter((r) => r.regionName === regionName);
    if (matching.length > 0) {
      setLeaderName(matching[0].leaderName);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveProfile({
      ...profile,
      name: name.trim(),
      area: area || uniqueLocations[0]?.regionName || 'Kadapa',
      leaderName:
        selectedLeaderObj?.leaderName || leaderName || 'Local Leader',
      party: selectedLeaderObj?.party || profile.party,
    });
  };

  if (mode === 'compact') {
    return (
      <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-extrabold text-white shadow-2xs">
            {(profile.name || 'U').trim().slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-slate-900">
              {profile.name}
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="h-3 w-3 text-emerald-600" />
                {profile.area}
              </span>
              <span>·</span>
              <span className="truncate font-semibold text-slate-700">
                {profile.leaderName}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={onLogout}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition active:scale-95 hover:bg-rose-100 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Log Out</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      {/* Warm Civic Welcome Banner */}
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-5 text-white shadow-lg">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/25">
          <PhoneCall className="h-3 w-3" />
          <span>1-Minute Telugu Voice Feedback</span>
        </div>
        <h2 className="font-telugu mt-2.5 text-xl font-extrabold leading-snug">
          మీ నాయకుడిపై మీ అభిప్రాయం చెప్పండి
        </h2>
        <p className="mt-1 text-xs text-slate-300">
          Speak naturally in Telugu or English—your voice goes directly into a feedback report.
        </p>

        {/* Simple 3-Step Visual Guide */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
          {[
            { num: '1', te: 'పేరు & ఊరు', en: 'Details' },
            { num: '2', te: 'రింగ్ కాల్', en: 'Voice Call' },
            { num: '3', te: 'నమోదు', en: 'Submitted' },
          ].map((s) => (
            <div
              key={s.num}
              className="rounded-xl bg-white/8 px-2 py-2 ring-1 ring-white/10"
            >
              <div className="mx-auto flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-extrabold text-slate-950">
                {s.num}
              </div>
              <div className="font-telugu mt-1 font-bold text-white">{s.te}</div>
              <div className="text-[10px] text-slate-400">{s.en}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Simple Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6"
      >
        {/* 1. Citizen Name */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <User className="h-3.5 w-3.5 text-indigo-500" />
            <span>Your Name · మీ పేరు</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            placeholder="Enter your name (ఉదా: రవి కుమార్)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>

        {/* 2. Search-or-Select Location Pills */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            <span>Select or Search Location · ప్రాంతం ఎంచుకోండి</span>
          </label>

          {/* Type to find location or leader */}
          <div className="relative mb-2.5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Type location or leader name (e.g., Kadapa, Badvel)..."
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            />
            {locationQuery && (
              <button
                type="button"
                onClick={() => setLocationQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {filteredLocations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-center text-xs text-slate-500">
              No location matching “{locationQuery}”. Try another name.
            </div>
          ) : (
            <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto pr-0.5">
              {filteredLocations.map((loc) => {
                const active = area === loc.regionName;
                return (
                  <button
                    key={loc.regionName}
                    type="button"
                    onClick={() => {
                      handleSelectRegion(loc.regionName);
                      setLocationQuery('');
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{loc.regionName}</span>
                    {loc.regionLocal && (
                      <span
                        className={`font-telugu ml-1 text-[11px] font-medium ${
                          active ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        ({loc.regionLocal})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Auto-Matched Local Leader Display (or 1-tap switcher if multiple in same location) */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Award className="h-3.5 w-3.5 text-amber-500" />
            <span>Local Leader · స్థానిక నాయకుడు</span>
          </label>

          {leadersInArea.length === 1 && selectedLeaderObj ? (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {selectedLeaderObj.leaderName}
                  </span>
                  {selectedLeaderObj.party && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                      {selectedLeaderObj.party}
                    </span>
                  )}
                </div>
                {selectedLeaderObj.leaderLocal && (
                  <div className="font-telugu mt-0.5 text-xs font-medium text-emerald-800">
                    {selectedLeaderObj.leaderLocal}
                  </div>
                )}
              </div>
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            </div>
          ) : (
            <div className="space-y-2">
              {leadersInArea.map((r) => {
                const chosen = selectedLeaderObj?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setLeaderName(r.leaderName)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      chosen
                        ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {r.leaderName}
                        </span>
                        {r.party && (
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                            {r.party}
                          </span>
                        )}
                      </div>
                      {r.leaderLocal && (
                        <div className="font-telugu text-xs text-slate-500">
                          {r.leaderLocal}
                        </div>
                      )}
                    </div>
                    {chosen && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 transition active:scale-98 hover:from-emerald-700 hover:to-teal-700"
        >
          <span>Continue to Call</span>
          <span className="font-telugu text-emerald-100">· కొనసాగండి</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Voice is recorded only during your feedback call</span>
        </div>
      </form>
    </div>
  );
}
