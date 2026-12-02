import { useMemo, useState } from 'react';
import {
  Search,
  PhoneCall,
  MapPin,
  Award,
  Inbox,
  X,
  ListChecks,
  LayoutGrid,
  SlidersHorizontal,
  Download,
  Share2,
  TrendingUp,
  Users,
  ThumbsUp,
  Sparkles,
} from 'lucide-react';
import type {
  DisplayLang,
  FeedbackCardRecord,
  InterviewLanguageCode,
  LanguageOption,
  QuestionTemplate,
  RegionLeader,
} from '../types';
import { FeedbackCard } from './FeedbackCard';
import { AdminQuestionsEditor } from './AdminQuestionsEditor';
import { AdminRegionsManager } from './AdminRegionsManager';

interface FeedbackDashboardProps {
  cards: FeedbackCardRecord[];
  loading: boolean;
  displayLang: DisplayLang;
  onDisplayLangChange: (lang: DisplayLang) => void;
  adminToken: string;
  interviewLanguage: InterviewLanguageCode;
  supportedLanguages: LanguageOption[];
  regions: RegionLeader[];
  adminSubTab: 'feedback' | 'locations' | 'questions';
  onAdminSubTabChange: (sub: 'feedback' | 'locations' | 'questions') => void;
  questionTemplates: QuestionTemplate[];
  onConfigSaved: (language: InterviewLanguageCode, templates: QuestionTemplate[]) => void;
  onRegionsSaved: (regions: RegionLeader[]) => void;
  onDeleteCard: (id: string) => void;
  onCopyCitizenLink: (location?: string, leader?: string) => void;
}

function escapeCsvCell(val: string | number | undefined): string {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function FeedbackDashboard({
  cards,
  loading,
  displayLang,
  onDisplayLangChange,
  adminToken,
  interviewLanguage,
  supportedLanguages,
  regions,
  adminSubTab,
  onAdminSubTabChange,
  questionTemplates,
  onConfigSaved,
  onRegionsSaved,
  onDeleteCard,
  onCopyCitizenLink,
}: FeedbackDashboardProps) {
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');
  const [selectedLeader, setSelectedLeader] = useState<string>('ALL');
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<
    'All' | 'Positive' | 'Neutral' | 'Negative'
  >('All');

  const allLocations = useMemo(() => {
    const set = new Set<string>();
    for (const r of regions) {
      if (r.regionName) set.add(r.regionName);
    }
    for (const c of cards) {
      if (c.confirmedArea) set.add(c.confirmedArea);
      if (c.profile?.area) set.add(c.profile.area);
    }
    return Array.from(set);
  }, [cards, regions]);

  const leaderOptions = useMemo(() => {
    const counts = new Map<string, number>();

    for (const r of regions) {
      const matchesLoc =
        selectedLocation === 'ALL' || r.regionName === selectedLocation;
      if (matchesLoc && r.leaderName) {
        counts.set(r.leaderName, 0);
      }
    }

    for (const c of cards) {
      const matchesLoc =
        selectedLocation === 'ALL' ||
        c.confirmedArea === selectedLocation ||
        c.profile.area === selectedLocation;
      if (!matchesLoc) continue;
      const leader = c.profile.leaderName;
      if (leader) {
        counts.set(leader, (counts.get(leader) || 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [cards, regions, selectedLocation]);

  const filteredCards = useMemo(() => {
    return cards.filter((card) => {
      if (
        selectedLocation !== 'ALL' &&
        card.confirmedArea !== selectedLocation &&
        card.profile.area !== selectedLocation
      ) {
        return false;
      }
      if (
        selectedLeader !== 'ALL' &&
        card.profile.leaderName !== selectedLeader
      ) {
        return false;
      }
      if (sentimentFilter !== 'All' && card.sentiment !== sentimentFilter) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        card.confirmedName.toLowerCase().includes(q) ||
        card.confirmedArea.toLowerCase().includes(q) ||
        card.profile.leaderName.toLowerCase().includes(q) ||
        card.summaryEnglish.toLowerCase().includes(q) ||
        card.summaryTelugu.toLowerCase().includes(q)
      );
    });
  }, [cards, selectedLocation, selectedLeader, sentimentFilter, search]);

  const stats = useMemo(() => {
    const total = filteredCards.length;
    const supportive = filteredCards.filter(
      (c) => c.supportStatus === 'Supportive'
    ).length;
    const goodPerf = filteredCards.filter(
      (c) => c.performanceRating === 'Good'
    ).length;
    const pos = filteredCards.filter((c) => c.sentiment === 'Positive').length;
    const neu = filteredCards.filter((c) => c.sentiment === 'Neutral').length;
    const neg = filteredCards.filter((c) => c.sentiment === 'Negative').length;

    const topicCounts = new Map<string, number>();
    for (const c of filteredCards) {
      for (const t of c.keyTopics || []) {
        topicCounts.set(t, (topicCounts.get(t) || 0) + 1);
      }
    }
    const topTopics = Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return {
      total,
      supportivePct: total ? Math.round((supportive / total) * 100) : 0,
      goodPerfPct: total ? Math.round((goodPerf / total) * 100) : 0,
      posPct: total ? Math.round((pos / total) * 100) : 0,
      neuPct: total ? Math.round((neu / total) * 100) : 0,
      negPct: total ? Math.round((neg / total) * 100) : 0,
      pos,
      neu,
      neg,
      topTopics,
    };
  }, [filteredCards]);

  function handleExportCsv() {
    if (filteredCards.length === 0) return;
    const headers = [
      'Date',
      'Citizen Name',
      'Location',
      'Leader Name',
      'Duration (s)',
      'Support Status',
      'Performance',
      'Sentiment',
      'Summary (English)',
      'Summary (Telugu)',
      'Q&A Transcript',
    ];
    const rows = filteredCards.map((c) => [
      new Date(c.startedAt || c.createdAt).toLocaleString('en-IN'),
      c.confirmedName || c.profile.name,
      c.confirmedArea || c.profile.area,
      c.profile.leaderName,
      c.durationSec,
      c.supportStatus,
      c.performanceRating,
      c.sentiment,
      c.summaryEnglish,
      c.summaryTelugu,
      c.qaItems
        .map((q, i) => `Q${i + 1}: ${q.answerEnglish} (${q.answerTelugu})`)
        .join(' | '),
    ]);

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((cell) => escapeCsvCell(cell)).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prajavoice-feedback-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Top Executive Section Buttons — Always Visible on Mobile & Desktop */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => onAdminSubTabChange('feedback')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all sm:text-sm ${
            adminSubTab === 'feedback'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Feedback</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
              adminSubTab === 'feedback'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {cards.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onAdminSubTabChange('locations')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all sm:text-sm ${
            adminSubTab === 'locations'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Locations</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
              adminSubTab === 'locations'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {regions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onAdminSubTabChange('questions')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all sm:text-sm ${
            adminSubTab === 'questions'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ListChecks className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Questions</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
              adminSubTab === 'questions'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {questionTemplates.length}
          </span>
        </button>
      </div>

      {adminSubTab === 'locations' ? (
        <AdminRegionsManager
          regions={regions}
          adminToken={adminToken}
          onRegionsSaved={onRegionsSaved}
        />
      ) : adminSubTab === 'questions' ? (
        <AdminQuestionsEditor
          language={interviewLanguage}
          supportedLanguages={supportedLanguages}
          templates={questionTemplates}
          regions={regions}
          adminToken={adminToken}
          onConfigSaved={onConfigSaved}
          onRegionsSaved={onRegionsSaved}
        />
      ) : (
        <>
          {/* Executive Analytics & Visual Sentiment Card */}
          <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 text-white shadow-lg ring-1 ring-slate-800 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  {selectedLeader !== 'ALL'
                    ? `Leader Report · ${selectedLeader}`
                    : selectedLocation !== 'ALL'
                      ? `Constituency Report · ${selectedLocation}`
                      : 'Andhra Pradesh · All Constituencies'}
                </div>
                <div className="mt-0.5 text-sm font-bold text-slate-100 sm:text-base">
                  Live Public Pulse
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {(selectedLocation !== 'ALL' || selectedLeader !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() =>
                      onCopyCitizenLink(
                        selectedLocation !== 'ALL' ? selectedLocation : undefined,
                        selectedLeader !== 'ALL' ? selectedLeader : undefined
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/30 transition hover:bg-emerald-500/30"
                  >
                    <Share2 className="h-3 w-3" />
                    <span>Share Targeted Link</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={filteredCards.length === 0}
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/15 transition hover:bg-white/20 disabled:opacity-40"
                >
                  <Download className="h-3 w-3" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* 3 Crisp Metric Tiles */}
            <div className="mt-3.5 grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Calls</span>
                  <Users className="h-3.5 w-3.5 text-indigo-400" />
                </div>
                <div className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
                  {stats.total}
                </div>
              </div>

              <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Support</span>
                  <ThumbsUp className="h-3.5 w-3.5 text-emerald-400" />
                </div>
                <div className="mt-1 text-xl font-extrabold text-emerald-400 sm:text-2xl">
                  {stats.supportivePct}%
                </div>
              </div>

              <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Good Perf</span>
                  <TrendingUp className="h-3.5 w-3.5 text-sky-400" />
                </div>
                <div className="mt-1 text-xl font-extrabold text-sky-400 sm:text-2xl">
                  {stats.goodPerfPct}%
                </div>
              </div>
            </div>

            {/* Sentiment Stacked Bar */}
            {stats.total > 0 && (
              <div className="mt-3.5">
                <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-slate-300">
                  <span className="text-emerald-400">Positive {stats.posPct}% ({stats.pos})</span>
                  <span className="text-amber-300">Neutral {stats.neuPct}% ({stats.neu})</span>
                  <span className="text-rose-400">Negative {stats.negPct}% ({stats.neg})</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                  {stats.posPct > 0 && (
                    <div
                      style={{ width: `${stats.posPct}%` }}
                      className="bg-emerald-400 transition-all"
                    />
                  )}
                  {stats.neuPct > 0 && (
                    <div
                      style={{ width: `${stats.neuPct}%` }}
                      className="bg-amber-400 transition-all"
                    />
                  )}
                  {stats.negPct > 0 && (
                    <div
                      style={{ width: `${stats.negPct}%` }}
                      className="bg-rose-500 transition-all"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Top Mentioned Citizen Topics */}
            {stats.topTopics.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Sparkles className="h-3 w-3 text-emerald-400" />
                  Top Topics:
                </span>
                {stats.topTopics.map(([topic, count]) => (
                  <span
                    key={topic}
                    className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100"
                  >
                    #{topic} · {count}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Button-Driven Location & Leader Filter Card */}
          <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4">
            {/* Location Buttons */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3 w-3 text-emerald-600" />
                  Location
                </span>
                {(selectedLocation !== 'ALL' || selectedLeader !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLocation('ALL');
                      setSelectedLeader('ALL');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600"
                  >
                    <X className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLocation('ALL');
                    setSelectedLeader('ALL');
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    selectedLocation === 'ALL'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All
                </button>
                {allLocations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setSelectedLocation(loc);
                      setSelectedLeader('ALL');
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      selectedLocation === loc
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            {/* Local Leader Buttons */}
            <div className="border-t border-slate-100 pt-2.5">
              <span className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Award className="h-3 w-3 text-amber-500" />
                Local Leader
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedLeader('ALL')}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                    selectedLeader === 'ALL'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All Leaders
                </button>
                {leaderOptions.map((l) => (
                  <button
                    key={l.name}
                    type="button"
                    onClick={() => setSelectedLeader(l.name)}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                      selectedLeader === l.name
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {l.name}{' '}
                    <span className="opacity-75">({l.count})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Inline Reading Language Toggle + Search Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
                {(
                  [
                    { id: 'telugu', label: 'తెలుగు' },
                    { id: 'both', label: 'Both' },
                    { id: 'english', label: 'EN' },
                  ] as Array<{ id: DisplayLang; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onDisplayLangChange(opt.id)}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      displayLang === opt.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowSearch((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                  showSearch || search || sentimentFilter !== 'All'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Search &amp; Sentiment</span>
              </button>
            </div>

            {showSearch && (
              <div className="space-y-2 border-t border-slate-100 pt-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search citizen name, area, or summary..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-8 text-xs text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['All', 'Positive', 'Neutral', 'Negative'] as const).map(
                    (item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSentimentFilter(item)}
                        className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                          sentimentFilter === item
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Citizen Feedback Cards */}
          <div>
            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading live citizen feedback...
              </div>
            ) : filteredCards.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Inbox className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  No Citizen Feedback Yet
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Share the Citizen link so people in this constituency can record their
                  voice feedback.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onCopyCitizenLink(
                      selectedLocation !== 'ALL' ? selectedLocation : undefined,
                      selectedLeader !== 'ALL' ? selectedLeader : undefined
                    )
                  }
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Copy Citizen Link
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredCards.map((card) => (
                  <FeedbackCard
                    key={card.id}
                    card={card}
                    displayLang={displayLang}
                    onDelete={onDeleteCard}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
