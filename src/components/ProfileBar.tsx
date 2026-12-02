import { useMemo, useState } from 'react';
import { User, MapPin, Award, ArrowRight, Edit3 } from 'lucide-react';
import type { CallerProfile, RegionLeader } from '../types';

interface ProfileBarProps {
  profile: CallerProfile;
  regions: RegionLeader[];
  onSaveProfile: (profile: CallerProfile) => void;
  mode: 'onboarding' | 'compact';
  onEditClick?: () => void;
  disabled?: boolean;
}

export function ProfileBar({
  profile,
  regions,
  onSaveProfile,
  mode,
  onEditClick,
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
  const [area, setArea] = useState(
    profile.area || uniqueLocations[0]?.regionName || ''
  );

  const leadersInArea = useMemo(() => {
    const list = regions.filter((r) => r.regionName === area);
    return list.length > 0 ? list : regions;
  }, [regions, area]);

  const [leaderName, setLeaderName] = useState(
    profile.leaderName || leadersInArea[0]?.leaderName || ''
  );

  const selectedLeaderObj =
    regions.find((r) => r.leaderName === leaderName) || leadersInArea[0];

  const handleSelectRegion = (regionName: string) => {
    setArea(regionName);
    const matching = regions.filter((r) => r.regionName === regionName);
    if (matching.length > 0) {
      setLeaderName(matching[0].leaderName);
    }
  };

  const handleSelectLeader = (leader: string) => {
    setLeaderName(leader);
    const match = regions.find((r) => r.leaderName === leader);
    if (match) setArea(match.regionName);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveProfile({
      ...profile,
      name: name.trim(),
      area: area || uniqueLocations[0]?.regionName || 'Kadapa',
      leaderName: leaderName || leadersInArea[0]?.leaderName || 'Local Leader',
      party: selectedLeaderObj?.party || profile.party,
    });
  };

  if (mode === 'compact') {
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
            <User className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-slate-900">
              {profile.name}
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="h-3 w-3 text-slate-400" />
                {profile.area}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <Award className="h-3 w-3 text-emerald-600" />
                {profile.leaderName}
              </span>
              {profile.party && (
                <span className="rounded-full bg-indigo-50 px-1.5 py-0.2 text-[10px] font-bold text-indigo-700">
                  {profile.party}
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={onEditClick}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <Edit3 className="h-3.5 w-3.5" />
          <span>Edit</span>
        </button>
      </div>
    );
  }

  const isKnownRegion = uniqueLocations.some((r) => r.regionName === area);
  const isKnownLeader = leadersInArea.some((r) => r.leaderName === leaderName);

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-md sm:p-7"
    >
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
          <User className="h-6 w-6" />
        </div>
        <h2 className="font-telugu mt-3 text-xl font-extrabold text-slate-900">
          మీ వివరాలు నమోదు చేయండి
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Enter your name &amp; choose your location and local leader to start.
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <User className="h-3.5 w-3.5 text-indigo-500" />
            <span>Your Name (మీ పేరు)</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            placeholder="e.g., Ravi Kumar"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            <span>Select Location (ప్రాంతం ఎంచుకోండి)</span>
          </label>
          <select
            value={isKnownRegion ? area : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') {
                handleSelectRegion(e.target.value);
              }
            }}
            className="font-telugu w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            {uniqueLocations.map((r) => (
              <option key={r.regionName} value={r.regionName}>
                {r.regionName} {r.regionLocal ? `(${r.regionLocal})` : ''}
              </option>
            ))}
            {!isKnownRegion && area && (
              <option value="__custom__">{area}</option>
            )}
          </select>
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Award className="h-3.5 w-3.5 text-amber-500" />
            <span>Select Local Leader &amp; Party (నాయకుడు)</span>
          </label>
          <select
            value={isKnownLeader ? leaderName : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') {
                handleSelectLeader(e.target.value);
              }
            }}
            className="font-telugu w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            {leadersInArea.map((r) => (
              <option key={r.id} value={r.leaderName}>
                {r.leaderName} {r.party ? `(${r.party})` : ''}
              </option>
            ))}
            {!isKnownLeader && leaderName && (
              <option value="__custom__">{leaderName}</option>
            )}
          </select>
        </div>

        <button
          type="submit"
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 transition active:scale-98 hover:bg-emerald-700"
        >
          <span>Save &amp; Enter</span>
          <span className="font-telugu text-emerald-100">· కొనసాగండి</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
