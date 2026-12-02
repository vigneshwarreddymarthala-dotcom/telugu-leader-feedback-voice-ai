import { useState } from 'react';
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
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newRegionName, setNewRegionName] = useState('');
  const [newLeaderName, setNewLeaderName] = useState('');
  const [newParty, setNewParty] = useState('YSRCP');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    if (!newRegionName.trim() || !newLeaderName.trim()) {
      setError('Please enter both Location and Leader Name.');
      return;
    }
    const next: RegionLeader[] = [
      ...drafts,
      {
        id: `reg_${Date.now()}`,
        regionName: newRegionName.trim(),
        leaderName: newLeaderName.trim(),
        party: newParty,
      },
    ];
    await persistRegions(
      next,
      `Added ${newRegionName.trim()} → ${newLeaderName.trim()} (live across Citizen & Admin)!`
    );
    setNewRegionName('');
    setNewLeaderName('');
  }

  async function handleDelete(idx: number) {
    if (drafts.length <= 1) {
      setError('Keep at least one Location & Leader active.');
      return;
    }
    const removed = drafts[idx];
    const next = drafts.filter((_, i) => i !== idx);
    setEditingIndex(null);
    await persistRegions(
      next,
      `Removed ${removed.regionName} (${removed.leaderName}).`
    );
  }

  return (
    <div className="space-y-4">
      {/* Add New Location & Leader Form */}
      <form
        onSubmit={handleAdd}
        className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Add Location &amp; Local Leader
              </h3>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Automatically syncs to Citizen dropdowns, AI voice questions (auto-translated to Telugu), and Admin feedback filters.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            <Sparkles className="h-2.5 w-2.5" />
            Live Sync
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              Location / Constituency
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Tirupati, Proddatur"
              value={newRegionName}
              onChange={(e) => setNewRegionName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              Leader Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Bhumana Abhinay Reddy"
              value={newLeaderName}
              onChange={(e) => setNewLeaderName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              Party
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
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>Add Location &amp; Leader</span>
        </button>

        {toast && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}
      </form>

      {/* Active Locations & Leaders List */}
      <div className="space-y-2.5">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Active Locations &amp; Leaders ({drafts.length})
        </h4>

        {drafts.map((r, idx) => {
          const isEditing = editingIndex === idx;
          return (
            <div
              key={r.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
            >
              {!isEditing ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {r.regionName}
                      </span>
                      {r.regionLocal && (
                        <span className="font-telugu text-xs text-slate-500">
                          ({r.regionLocal})
                        </span>
                      )}
                      {r.party && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          {r.party}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
                      <Award className="h-3.5 w-3.5 text-amber-500" />
                      <strong className="font-semibold">{r.leaderName}</strong>
                      {r.leaderLocal && (
                        <span className="font-telugu text-slate-500">
                          · {r.leaderLocal}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingIndex(idx)}
                      title="Edit location & leader"
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={saving || drafts.length <= 1}
                      onClick={() => handleDelete(idx)}
                      title="Delete location & leader"
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={r.regionName}
                      onChange={(e) => {
                        const next = [...drafts];
                        next[idx] = {
                          ...r,
                          regionName: e.target.value,
                          regionLocal: '',
                        };
                        setDrafts(next);
                      }}
                      placeholder="Location"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-emerald-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={r.leaderName}
                      onChange={(e) => {
                        const next = [...drafts];
                        next[idx] = {
                          ...r,
                          leaderName: e.target.value,
                          leaderLocal: '',
                        };
                        setDrafts(next);
                      }}
                      placeholder="Leader Name"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-emerald-500 focus:outline-none"
                    />
                    <select
                      value={r.party || 'YSRCP'}
                      onChange={(e) => {
                        const next = [...drafts];
                        next[idx] = { ...r, party: e.target.value };
                        setDrafts(next);
                      }}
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
                        setEditingIndex(null);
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
                          'Location & Leader updated everywhere!'
                        );
                        setEditingIndex(null);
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
  );
}
