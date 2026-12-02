import { useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  Trash2,
  Edit3,
  Save,
  CheckCircle2,
  Loader2,
  Award,
  Sparkles,
  X,
} from 'lucide-react';
import type { RegionLeader } from '../types';

interface AdminRegionsManagerProps {
  regions: RegionLeader[];
  adminToken: string;
  onRegionsSaved: (next: RegionLeader[]) => void;
}

export function AdminRegionsManager({
  regions,
  adminToken,
  onRegionsSaved,
}: AdminRegionsManagerProps) {
  const [drafts, setDrafts] = useState<RegionLeader[]>(regions);
  const [showAddForm, setShowAddForm] = useState(true);
  const [locationChoice, setLocationChoice] = useState<string>(
    regions[0]?.regionName || '__new__'
  );
  const [newLocationName, setNewLocationName] = useState('');
  const [newLeaderName, setNewLeaderName] = useState('');
  const [newParty, setNewParty] = useState('YSRCP');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uniqueLocations = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of drafts) {
      if (!map.has(r.regionName)) {
        map.set(r.regionName, r.regionLocal || '');
      }
    }
    return Array.from(map.entries()).map(([name, local]) => ({ name, local }));
  }, [drafts]);

  const groupedByLocation = useMemo(() => {
    const groups = new Map<string, { local: string; items: RegionLeader[] }>();
    for (const r of drafts) {
      if (!groups.has(r.regionName)) {
        groups.set(r.regionName, { local: r.regionLocal || '', items: [] });
      }
      groups.get(r.regionName)!.items.push(r);
    }
    return Array.from(groups.entries());
  }, [drafts]);

  async function persistRegions(nextList: RegionLeader[], msg: string) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/regions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({ regions: nextList }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not save locations');
      }
      const data = await res.json();
      setDrafts(data.regions);
      onRegionsSaved(data.regions);
      setToast(msg);
      setTimeout(() => setToast(null), 3200);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const finalLocation =
      locationChoice === '__new__'
        ? newLocationName.trim()
        : locationChoice.trim();

    if (!finalLocation) {
      setError('Please select a location or type a new location name.');
      return;
    }
    if (!newLeaderName.trim()) {
      setError('Please enter the leader name.');
      return;
    }

    const existingLocObj = drafts.find(
      (r) => r.regionName.toLowerCase() === finalLocation.toLowerCase()
    );

    const next: RegionLeader[] = [
      ...drafts,
      {
        id: `reg_${Date.now()}`,
        regionName: existingLocObj ? existingLocObj.regionName : finalLocation,
        regionLocal: existingLocObj?.regionLocal || '',
        leaderName: newLeaderName.trim(),
        party: newParty,
      },
    ];

    await persistRegions(
      next,
      `Added ${newLeaderName.trim()} to ${existingLocObj ? existingLocObj.regionName : finalLocation}!`
    );
    setLocationChoice(existingLocObj ? existingLocObj.regionName : finalLocation);
    setNewLocationName('');
    setNewLeaderName('');
  }

  async function handleDelete(id: string) {
    if (drafts.length <= 1) {
      setError('Keep at least one Location & Leader active.');
      return;
    }
    const removed = drafts.find((d) => d.id === id);
    const next = drafts.filter((d) => d.id !== id);
    setEditingId(null);
    await persistRegions(
      next,
      removed
        ? `Deleted ${removed.leaderName} (${removed.regionName}).`
        : 'Leader deleted.'
    );
  }

  return (
    <div className="space-y-4">
      {/* Header + Add Leader Toggle Button */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Locations &amp; Local Leaders
              </h3>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                <Sparkles className="h-2.5 w-2.5" />
                Auto-Syncs
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Select an existing location or add a new one. Changes reflect in Citizen dropdowns, AI voice questions, and Admin filters immediately.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${
              showAddForm
                ? 'border border-slate-200 bg-slate-100 text-slate-700'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {showAddForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Hide Form</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Add Leader</span>
              </>
            )}
          </button>
        </div>

        {/* Add Leader Form (Pick Existing Location OR Create New Location) */}
        {showAddForm && (
          <form
            onSubmit={handleAdd}
            className="mt-4 space-y-3 border-t border-slate-100 pt-4"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  1. Location (Select existing or add new)
                </label>
                <select
                  value={locationChoice}
                  onChange={(e) => setLocationChoice(e.target.value)}
                  className="font-telugu w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                >
                  {uniqueLocations.map((loc) => (
                    <option key={loc.name} value={loc.name}>
                      {loc.name} {loc.local ? `(${loc.local})` : ''}
                    </option>
                  ))}
                  <option value="__new__">+ Add New Location...</option>
                </select>
              </div>

              {locationChoice === '__new__' && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-emerald-700">
                    New Location Name
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g., Tirupati, Proddatur, Pulivendula"
                    value={newLocationName}
                    onChange={(e) => setNewLocationName(e.target.value)}
                    className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 py-2.5 text-sm font-medium focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  2. Leader Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter exact leader name"
                  value={newLeaderName}
                  onChange={(e) => setNewLeaderName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  3. Party
                </label>
                <select
                  value={newParty}
                  onChange={(e) => setNewParty(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                >
                  <option value="YSRCP">YSRCP</option>
                  <option value="TDP">TDP</option>
                  <option value="Janasena">Janasena</option>
                  <option value="Congress">Congress</option>
                  <option value="BJP">BJP</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Save Leader</span>
            </button>
          </form>
        )}

        {toast && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Locations Grouped List */}
      <div className="space-y-3">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          All Locations ({groupedByLocation.length}) · {drafts.length} Leaders
        </h4>

        {groupedByLocation.map(([locName, group]) => (
          <div
            key={locName}
            className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
          >
            {/* Location Group Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-sm font-bold text-slate-900">
                  {locName}
                </span>
                {group.local && (
                  <span className="font-telugu text-xs text-slate-500">
                    ({group.local})
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setLocationChoice(locName);
                  setShowAddForm(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
              >
                <Plus className="h-3 w-3" />
                <span>Add Leader Here</span>
              </button>
            </div>

            {/* Leaders under this Location */}
            <div className="divide-y divide-slate-100">
              {group.items.map((r) => {
                const isEditing = editingId === r.id;
                return (
                  <div key={r.id} className="px-4 py-3">
                    {!isEditing ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Award className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span className="text-sm font-semibold text-slate-900">
                              {r.leaderName}
                            </span>
                            {r.party && (
                              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                {r.party}
                              </span>
                            )}
                          </div>
                          {r.leaderLocal && (
                            <div className="font-telugu mt-0.5 pl-5 text-xs text-slate-500">
                              {r.leaderLocal}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingId(r.id)}
                            title="Edit leader"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={saving || drafts.length <= 1}
                            onClick={() => handleDelete(r.id)}
                            title="Delete leader"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <input
                            type="text"
                            value={r.regionName}
                            onChange={(e) =>
                              setDrafts((prev) =>
                                prev.map((item) =>
                                  item.id === r.id
                                    ? {
                                        ...item,
                                        regionName: e.target.value,
                                        regionLocal: '',
                                      }
                                    : item
                                )
                              )
                            }
                            placeholder="Location"
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-emerald-500 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={r.leaderName}
                            onChange={(e) =>
                              setDrafts((prev) =>
                                prev.map((item) =>
                                  item.id === r.id
                                    ? {
                                        ...item,
                                        leaderName: e.target.value,
                                        leaderLocal: '',
                                      }
                                    : item
                                )
                              )
                            }
                            placeholder="Leader Name"
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-emerald-500 focus:outline-none"
                          />
                          <select
                            value={r.party || 'YSRCP'}
                            onChange={(e) =>
                              setDrafts((prev) =>
                                prev.map((item) =>
                                  item.id === r.id
                                    ? { ...item, party: e.target.value }
                                    : item
                                )
                              )
                            }
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-emerald-500 focus:outline-none"
                          >
                            <option value="YSRCP">YSRCP</option>
                            <option value="TDP">TDP</option>
                            <option value="Janasena">Janasena</option>
                            <option value="Congress">Congress</option>
                            <option value="BJP">BJP</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setDrafts(regions);
                              setEditingId(null);
                            }}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={async () => {
                              await persistRegions(
                                drafts,
                                'Leader updated everywhere!'
                              );
                              setEditingId(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
