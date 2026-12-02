import { useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Loader2,
  Edit3,
} from 'lucide-react';
import type { QuestionTemplate } from '../types';

interface AdminQuestionsEditorProps {
  templates: QuestionTemplate[];
  adminToken: string;
  onTemplatesSaved: (next: QuestionTemplate[]) => void;
}

export function AdminQuestionsEditor({
  templates,
  adminToken,
  onTemplatesSaved,
}: AdminQuestionsEditorProps) {
  const [drafts, setDrafts] = useState<QuestionTemplate[]>(templates);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newLabel, setNewLabel] = useState('');
  const [newEnglish, setNewEnglish] = useState('');
  const [newTelugu, setNewTelugu] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function persistList(nextList: QuestionTemplate[], toastMsg: string) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/questions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({ templates: nextList }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not save questions');
      }
      const data = await res.json();
      setDrafts(data.templates);
      onTemplatesSaved(data.templates);
      setSavedToast(toastMsg);
      setTimeout(() => setSavedToast(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save questions');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!newEnglish.trim() && !newTelugu.trim()) {
      setError('Please enter the question in Telugu or English.');
      return;
    }
    const item: QuestionTemplate = {
      id: `custom_${Date.now()}`,
      labelEnglish: newLabel.trim() || `Question ${drafts.length + 1}`,
      labelTelugu: '',
      textEnglish: newEnglish.trim(),
      textTelugu: newTelugu.trim(),
    };
    const next = [...drafts, item];
    await persistList(next, 'New question added & auto-translated!');
    setNewLabel('');
    setNewEnglish('');
    setNewTelugu('');
    setShowAddForm(false);
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= drafts.length) return;
    const next = [...drafts];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setDrafts(next);
    await persistList(next, 'Question order updated!');
  }

  async function handleDelete(idx: number) {
    if (drafts.length <= 1) {
      setError('At least one question is required for the AI call.');
      return;
    }
    const next = drafts.filter((_, i) => i !== idx);
    setDrafts(next);
    setEditingIndex(null);
    await persistList(next, 'Question removed!');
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
      setDrafts(data.templates);
      onTemplatesSaved(data.templates);
      setEditingIndex(null);
      setSavedToast('Default 4 questions restored!');
      setTimeout(() => setSavedToast(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reset failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                AI Voice Interview Questions ({drafts.length})
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <Sparkles className="h-3 w-3" />
                Auto-Translates
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Add, edit, or reorder questions. Changes apply immediately to every new
              Citizen Voice Call. You can use <code className="rounded bg-slate-100 px-1">{'{name}'}</code> and{' '}
              <code className="rounded bg-slate-100 px-1">{'{leader}'}</code>.
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button
              type="button"
              disabled={saving}
              onClick={() => setShowAddForm((prev) => !prev)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 sm:flex-none"
            >
              <Plus className="h-4 w-4" />
              <span>Add Question</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {savedToast && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{savedToast}</span>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Add New Question Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddQuestion}
          className="space-y-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50/40 p-4 sm:p-5"
        >
          <div className="text-sm font-bold text-slate-900">
            Add New Question (Type English or Telugu — the other fills automatically)
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Short Topic Label (e.g., Water Supply / Roads)
            </label>
            <input
              type="text"
              placeholder="e.g., Drinking Water"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Question in English (optional if Telugu filled)
            </label>
            <textarea
              rows={2}
              placeholder="e.g., Are drinking water and road facilities good in your area?"
              value={newEnglish}
              onChange={(e) => setNewEnglish(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Question in Telugu — తెలుగు (optional — auto-translated from English!)
            </label>
            <textarea
              rows={2}
              placeholder="ఉదా: మీ ప్రాంతంలో త్రాగునీరు మరియు రోడ్ల సౌకర్యాలు బాగున్నాయా?"
              value={newTelugu}
              onChange={(e) => setNewTelugu(e.target.value)}
              className="font-telugu w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save New Question</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Questions List */}
      <div className="space-y-3">
        {drafts.map((q, idx) => {
          const isEditing = editingIndex === idx;
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
                    Q{idx + 1}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {q.labelEnglish}
                    </div>
                    <div className="font-telugu text-[11px] text-slate-500">
                      {q.labelTelugu}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0 || saving}
                    onClick={() => handleMove(idx, -1)}
                    title="Move up"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === drafts.length - 1 || saving}
                    onClick={() => handleMove(idx, 1)}
                    title="Move down"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingIndex(isEditing ? null : idx)}
                    title="Edit question"
                    className={`rounded-lg p-1.5 transition ${
                      isEditing
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || drafts.length <= 1}
                    onClick={() => handleDelete(idx)}
                    title="Delete question"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {!isEditing ? (
                <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3">
                  <p className="font-telugu text-sm font-medium text-slate-900">
                    {q.textTelugu}
                  </p>
                  <p className="text-xs text-slate-500">{q.textEnglish}</p>
                </div>
              ) : (
                <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Label (English)
                      </label>
                      <input
                        type="text"
                        value={q.labelEnglish}
                        onChange={(e) => {
                          const next = [...drafts];
                          next[idx] = { ...q, labelEnglish: e.target.value };
                          setDrafts(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Label (తెలుగు)
                      </label>
                      <input
                        type="text"
                        value={q.labelTelugu}
                        onChange={(e) => {
                          const next = [...drafts];
                          next[idx] = { ...q, labelTelugu: e.target.value };
                          setDrafts(next);
                        }}
                        className="font-telugu w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Question Spoken in Telugu (తెలుగు) — clear to auto-translate from English
                    </label>
                    <textarea
                      rows={2}
                      value={q.textTelugu}
                      onChange={(e) => {
                        const next = [...drafts];
                        next[idx] = { ...q, textTelugu: e.target.value };
                        setDrafts(next);
                      }}
                      className="font-telugu w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Question in English
                    </label>
                    <textarea
                      rows={2}
                      value={q.textEnglish}
                      onChange={(e) => {
                        const next = [...drafts];
                        next[idx] = { ...q, textEnglish: e.target.value };
                        setDrafts(next);
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDrafts(templates);
                        setEditingIndex(null);
                      }}
                      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        await persistList(drafts, 'Question updated!');
                        setEditingIndex(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      <span>Save Changes</span>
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
