import { useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  CheckCircle2,
  Languages,
  Loader2,
  Edit3,
  MapPin,
  Eye,
} from 'lucide-react';
import type {
  InterviewLanguageCode,
  LanguageOption,
  QuestionTemplate,
  RegionLeader,
} from '../types';

const FALLBACK_LANGUAGES: LanguageOption[] = [
  { code: 'te-IN', shortCode: 'te', nameNative: 'తెలుగు', nameEnglish: 'Telugu' },
  { code: 'en-IN', shortCode: 'en', nameNative: 'English', nameEnglish: 'English' },
  { code: 'hi-IN', shortCode: 'hi', nameNative: 'हिन्दी', nameEnglish: 'Hindi' },
  { code: 'ta-IN', shortCode: 'ta', nameNative: 'தமிழ்', nameEnglish: 'Tamil' },
  { code: 'kn-IN', shortCode: 'kn', nameNative: 'ಕನ್ನಡ', nameEnglish: 'Kannada' },
];

interface AdminQuestionsEditorProps {
  language: InterviewLanguageCode;
  supportedLanguages: LanguageOption[];
  templates: QuestionTemplate[];
  regions: RegionLeader[];
  adminToken: string;
  onConfigSaved: (language: InterviewLanguageCode, templates: QuestionTemplate[]) => void;
  onRegionsSaved: (regions: RegionLeader[]) => void;
}

export function AdminQuestionsEditor({
  language,
  supportedLanguages,
  templates,
  regions,
  adminToken,
  onConfigSaved,
  onRegionsSaved,
}: AdminQuestionsEditorProps) {
  const langs = supportedLanguages.length > 0 ? supportedLanguages : FALLBACK_LANGUAGES;
  const [activeLang, setActiveLang] = useState<InterviewLanguageCode>(language);
  const [drafts, setDrafts] = useState<QuestionTemplate[]>(templates);
  const [regionDrafts, setRegionDrafts] = useState<RegionLeader[]>(regions);
  const [previewRegionId, setPreviewRegionId] = useState<string>(regions[0]?.id || '');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showRegionsPanel, setShowRegionsPanel] = useState(false);

  const [newLabel, setNewLabel] = useState('');
  const [newEnglish, setNewEnglish] = useState('');
  const [newLocal, setNewLocal] = useState('');

  const [newRegionName, setNewRegionName] = useState('');
  const [newRegionLeader, setNewRegionLeader] = useState('');
  const [newRegionParty, setNewRegionParty] = useState('YSRCP');

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedLangObj = langs.find((l) => l.code === activeLang) || langs[0];
  const previewRegion =
    regionDrafts.find((r) => r.id === previewRegionId) || regionDrafts[0];

  function formatPreview(text: string, local: boolean): string {
    if (!previewRegion) return text;
    const leader =
      local && activeLang === 'te-IN' && previewRegion.leaderLocal
        ? previewRegion.leaderLocal
        : previewRegion.leaderName;
    const area =
      local && activeLang === 'te-IN' && previewRegion.regionLocal
        ? previewRegion.regionLocal
        : previewRegion.regionName;
    return text
      .replace(/\{name\}/gi, local && activeLang === 'te-IN' ? 'రవి' : 'Ravi')
      .replace(/\{leader\}/gi, leader)
      .replace(/\{area\}/gi, area);
  }

  async function persistQuestions(
    nextList: QuestionTemplate[],
    nextLang: InterviewLanguageCode,
    retranslateAll: boolean,
    toastMsg: string
  ) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/questions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({
          language: nextLang,
          templates: nextList,
          retranslateAll,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not save questions');
      }
      const data = await res.json();
      setActiveLang(data.language);
      setDrafts(data.templates);
      onConfigSaved(data.language, data.templates);
      setSavedToast(toastMsg);
      setTimeout(() => setSavedToast(null), 3200);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save questions');
    } finally {
      setSaving(false);
    }
  }

  async function handleLanguageChange(nextLang: InterviewLanguageCode) {
    setActiveLang(nextLang);
    const label = langs.find((l) => l.code === nextLang)?.nameEnglish || nextLang;
    await persistQuestions(
      drafts,
      nextLang,
      true,
      `Questions automatically formed in ${label}!`
    );
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!newEnglish.trim() && !newLocal.trim()) {
      setError('Enter the question in English or your selected language.');
      return;
    }
    // Automatically convert "your local leader" / "local leader" into {leader} placeholder
    const normalizedEnglish = newEnglish
      .trim()
      .replace(/\b(?:your\s+)?local\s+leader\b/gi, '{leader}');
    const item: QuestionTemplate = {
      id: `custom_${Date.now()}`,
      labelEnglish: newLabel.trim() || `Question ${drafts.length + 1}`,
      labelTelugu: '',
      textEnglish: normalizedEnglish,
      textTelugu: newLocal.trim(),
    };
    const next = [...drafts, item];
    await persistQuestions(
      next,
      activeLang,
      false,
      `Question added & formed in ${selectedLangObj.nameEnglish}!`
    );
    setNewLabel('');
    setNewEnglish('');
    setNewLocal('');
    setShowAddForm(false);
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= drafts.length) return;
    const next = [...drafts];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setDrafts(next);
    await persistQuestions(next, activeLang, false, 'Question order updated!');
  }

  async function handleDelete(idx: number) {
    if (drafts.length <= 1) {
      setError('At least one question is required.');
      return;
    }
    const next = drafts.filter((_, i) => i !== idx);
    setDrafts(next);
    setEditingIndex(null);
    await persistQuestions(next, activeLang, false, 'Question removed!');
  }

  async function handleResetDefaults() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/questions/reset', {
        method: 'POST',
        headers: { 'x-admin-token': adminToken },
      });
      if (!res.ok) throw new Error('Could not reset questions');
      const data = await res.json();
      setActiveLang(data.language);
      setDrafts(data.templates);
      onConfigSaved(data.language, data.templates);
      setEditingIndex(null);
      setSavedToast('Default Telugu questions restored!');
      setTimeout(() => setSavedToast(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reset failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddRegion(e: React.FormEvent) {
    e.preventDefault();
    if (!newRegionName.trim() || !newRegionLeader.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const nextRegions: RegionLeader[] = [
        ...regionDrafts,
        {
          id: `reg_${Date.now()}`,
          regionName: newRegionName.trim(),
          leaderName: newRegionLeader.trim(),
          party: newRegionParty,
        },
      ];
      const res = await fetch('/api/admin/regions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({ regions: nextRegions }),
      });
      if (!res.ok) throw new Error('Failed to save region');
      const data = await res.json();
      setRegionDrafts(data.regions);
      onRegionsSaved(data.regions);
      setNewRegionName('');
      setNewRegionLeader('');
      setSavedToast('Region & exact leader saved!');
      setTimeout(() => setSavedToast(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save region');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveRegionsList(nextRegions: RegionLeader[]) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/regions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({ regions: nextRegions }),
      });
      if (!res.ok) throw new Error('Failed to update regions');
      const data = await res.json();
      setRegionDrafts(data.regions);
      onRegionsSaved(data.regions);
      setSavedToast('Regions & Leaders updated!');
      setTimeout(() => setSavedToast(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* 1. Language Selector & Live Region Preview */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Voice Call Language &amp; Questions
            </h3>
          </div>
          {saving && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Updating...
            </span>
          )}
        </div>

        {/* Language Pills */}
        <div className="flex flex-wrap gap-1.5">
          {langs.map((lang) => (
            <button
              key={lang.code}
              type="button"
              disabled={saving}
              onClick={() => handleLanguageChange(lang.code)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                activeLang === lang.code
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {lang.nameNative}
              {lang.nameNative !== lang.nameEnglish ? ` · ${lang.nameEnglish}` : ''}
            </button>
          ))}
        </div>

        {/* Preview Region Picker */}
        <div className="flex flex-col gap-2 rounded-xl bg-emerald-50/70 p-3 ring-1 ring-emerald-200/70 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
            <Eye className="h-3.5 w-3.5 text-emerald-700" />
            <span>Preview exact leader name for region:</span>
          </div>
          <select
            value={previewRegion?.id || ''}
            onChange={(e) => setPreviewRegionId(e.target.value)}
            className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
          >
            {regionDrafts.map((r) => (
              <option key={r.id} value={r.id}>
                {r.regionName} → {r.leaderName} {r.party ? `(${r.party})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => setShowAddForm((prev) => !prev)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>Add Question</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => setShowRegionsPanel((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
              showRegionsPanel
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Regions ({regionDrafts.length})</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleResetDefaults}
            title="Reset default questions"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {savedToast && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{savedToast}</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Collapsible Regions & Exact Leaders Manager */}
      {showRegionsPanel && (
        <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <div className="text-xs font-bold text-slate-900">
            Region → Exact Local Leader Directory (Used automatically in all questions)
          </div>

          <div className="space-y-2">
            {regionDrafts.map((r, i) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900">
                    <span>{r.regionName} →</span>
                    <span className="text-emerald-700">{r.leaderName}</span>
                    {r.party && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {r.party}
                      </span>
                    )}
                  </div>
                  {(r.regionLocal || r.leaderLocal) && (
                    <div className="font-telugu text-[11px] text-slate-500">
                      {r.regionLocal} → {r.leaderLocal}
                    </div>
                  )}
                </div>
                {regionDrafts.length > 1 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      handleSaveRegionsList(
                        regionDrafts.filter((_, idx) => idx !== i)
                      )
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddRegion} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Location (e.g., Kadapa)"
              value={newRegionName}
              onChange={(e) => setNewRegionName(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Exact Leader Name"
              value={newRegionLeader}
              onChange={(e) => setNewRegionLeader(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={newRegionParty}
              onChange={(e) => setNewRegionParty(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="YSRCP">YSRCP</option>
              <option value="Congress">Congress</option>
              <option value="TDP">TDP</option>
              <option value="Janasena">Janasena</option>
              <option value="BJP">BJP</option>
              <option value="BRS">BRS</option>
              <option value="Other">Other</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              + Add Leader
            </button>
          </form>
        </div>
      )}

      {/* Add New Question Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddQuestion}
          className="space-y-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50/40 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-900">
              New Question (Leader name is injected automatically!)
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setNewEnglish((prev) =>
                    prev ? `${prev.trim()} {leader} ` : '{leader} '
                  )
                }
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-300 hover:bg-emerald-50"
              >
                + {'{leader}'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setNewEnglish((prev) =>
                    prev ? `${prev.trim()} {area} ` : '{area} '
                  )
                }
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-300 hover:bg-indigo-50"
              >
                + {'{area}'}
              </button>
            </div>
          </div>

          <input
            type="text"
            placeholder="Topic label (e.g., Drinking Water)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />

          <textarea
            rows={2}
            placeholder="Type question in English (e.g., Did {leader} improve water supply in {area}?)"
            value={newEnglish}
            onChange={(e) => setNewEnglish(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />

          {activeLang !== 'en-IN' && (
            <textarea
              rows={2}
              placeholder={`Optional: type in ${selectedLangObj.nameNative} (leave empty to auto-form!)`}
              value={newLocal}
              onChange={(e) => setNewLocal(e.target.value)}
              className="font-telugu w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Question</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Questions List (Showing Live Formed Preview for Selected Region!) */}
      <div className="space-y-2.5">
        {drafts.map((q, idx) => {
          const isEditing = editingIndex === idx;
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-bold text-white">
                    Q{idx + 1}
                  </span>
                  <div className="text-xs font-bold text-slate-900">
                    {q.labelEnglish}
                  </div>
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0 || saving}
                    onClick={() => handleMove(idx, -1)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === drafts.length - 1 || saving}
                    onClick={() => handleMove(idx, 1)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingIndex(isEditing ? null : idx)}
                    className={`rounded-lg p-1.5 ${
                      isEditing
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || drafts.length <= 1}
                    onClick={() => handleDelete(idx)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {!isEditing ? (
                <div className="mt-2.5 rounded-xl bg-slate-50 p-3">
                  <p className="font-telugu text-sm font-semibold text-slate-900">
                    {formatPreview(
                      activeLang === 'en-IN' ? q.textEnglish : q.textTelugu,
                      activeLang !== 'en-IN'
                    )}
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                  <input
                    type="text"
                    value={q.labelEnglish}
                    onChange={(e) => {
                      const next = [...drafts];
                      next[idx] = { ...q, labelEnglish: e.target.value };
                      setDrafts(next);
                    }}
                    placeholder="Topic label"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={q.textEnglish}
                    onChange={(e) => {
                      const next = [...drafts];
                      next[idx] = { ...q, textEnglish: e.target.value };
                      setDrafts(next);
                    }}
                    placeholder="Question in English (supports {leader}, {area}, {name})"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                  {activeLang !== 'en-IN' && (
                    <textarea
                      rows={2}
                      value={q.textTelugu}
                      onChange={(e) => {
                        const next = [...drafts];
                        next[idx] = { ...q, textTelugu: e.target.value };
                        setDrafts(next);
                      }}
                      placeholder={`Question in ${selectedLangObj.nameNative} (clear to auto-translate)`}
                      className="font-telugu w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDrafts(templates);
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
                        await persistQuestions(
                          drafts,
                          activeLang,
                          false,
                          'Question saved!'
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
