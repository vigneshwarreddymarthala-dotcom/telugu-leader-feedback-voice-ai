import { useMemo, useState } from 'react';
import {
  Search,
  PhoneCall,
  ThumbsUp,
  Award,
  MapPin,
  Users,
  ShieldCheck,
  Inbox,
  ChevronRight,
  X,
  ListChecks,
  LayoutGrid,
} from 'lucide-react';
import type {
  DisplayLang,
  FeedbackCardRecord,
  QuestionTemplate,
} from '../types';
import { DEFAULT_PROFILES, LOCATION_OPTIONS } from '../data/profiles';
import { FeedbackCard } from './FeedbackCard';
import { AdminQuestionsEditor } from './AdminQuestionsEditor';

interface FeedbackDashboardProps {
  cards: FeedbackCardRecord[];
  loading: boolean;
  displayLang: DisplayLang;
  adminToken: string;
  adminSubTab: 'feedback' | 'questions';
  onAdminSubTabChange: (sub: 'feedback' | 'questions') => void;
  questionTemplates: QuestionTemplate[];
  onQuestionTemplatesSaved: (next: QuestionTemplate[]) => void;
  onDeleteCard: (id: string) => void;
  onCopyCitizenLink: (location?: string, leader?: string) => void;
}

interface LeaderSummary {
  leaderName: string;
  locations: string[];
  totalFeedback: number;
  supportiveCount: number;
  goodPerfCount: number;
}

export function FeedbackDashboard({
  cards,
  loading,
  displayLang,
  adminToken,
  adminSubTab,
  onAdminSubTabChange,
  questionTemplates,
  onQuestionTemplatesSaved,
  onDeleteCard,
  onCopyCitizenLink,
}: FeedbackDashboardProps) {
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');
  const [selectedLeader, setSelectedLeader] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<
    'All' | 'Positive' | 'Neutral' | 'Negative'
  >('All');

  const allLocations = useMemo(() => {
    const set = new Set<string>(LOCATION_OPTIONS);
    for (const p of DEFAULT_PROFILES) {
      if (p.area) set.add(p.area);
    }
    for (const c of cards) {
      if (c.confirmedArea) set.add(c.confirmedArea);
      if (c.profile?.area) set.add(c.profile.area);
    }
    return Array.from(set);
  }, [cards]);

  const leaders = useMemo<LeaderSummary[]>(() => {
    const map = new Map<string, LeaderSummary>();

    const ensureLeader = (leaderName: string, loc: string) => {
      if (!leaderName) return;
      if (selectedLocation !== 'ALL' && loc !== selectedLocation) return;
      if (!map.has(leaderName)) {
        map.set(leaderName, {
          leaderName,
          locations: loc ? [loc] : [],
          totalFeedback: 0,
          supportiveCount: 0,
          goodPerfCount: 0,
        });
      } else if (loc && !map.get(leaderName)!.locations.includes(loc)) {
        map.get(leaderName)!.locations.push(loc);
      }
    };

    for (const p of DEFAULT_PROFILES) {
      ensureLeader(p.leaderName, p.area);
    }

    for (const c of cards) {
      const cardLoc = c.confirmedArea || c.profile.area;
      const matchesLoc =
        selectedLocation === 'ALL' ||
        c.confirmedArea === selectedLocation ||
        c.profile.area === selectedLocation;
      if (!matchesLoc) continue;

      ensureLeader(c.profile.leaderName, cardLoc);
      const entry = map.get(c.profile.leaderName);
      if (entry) {
        entry.totalFeedback += 1;
        if (c.supportStatus === 'Supportive') entry.supportiveCount += 1;
        if (c.performanceRating === 'Good') entry.goodPerfCount += 1;
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.totalFeedback - a.totalFeedback
    );
  }, [cards, selectedLocation]);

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
    return {
      total,
      supportivePct: total ? Math.round((supportive / total) * 100) : 0,
      goodPerfPct: total ? Math.round((goodPerf / total) * 100) : 0,
    };
  }, [filteredCards]);

  return (
    <div className="space-y-5">
      {/* Segmented Sub-Tab Switch: Citizen Feedback vs Manage Questions */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1">
        <button
          type="button"
          onClick={() => onAdminSubTabChange('feedback')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
            adminSubTab === 'feedback'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Citizen Feedback ({cards.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onAdminSubTabChange('questions')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
            adminSubTab === 'questions'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ListChecks className="h-4 w-4" />
          <span>Manage Questions ({questionTemplates.length})</span>
        </button>
      </div>

      {adminSubTab === 'questions' ? (
        <AdminQuestionsEditor
          templates={questionTemplates}
          adminToken={adminToken}
          onTemplatesSaved={onQuestionTemplatesSaved}
        />
      ) : (
        <>
          {/* Admin Location & Leader Filter Card */}
          <section className="rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-900 to-slate-800 p-4 text-white shadow-lg sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
                    Admin Feedback Explorer
                  </h2>
                  <p className="text-[11px] text-slate-300 sm:text-xs">
                    Pick a Location or Local Leader to view people&apos;s feedback
                  </p>
                </div>
              </div>

              {(selectedLocation !== 'ALL' || selectedLeader !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLocation('ALL');
                    setSelectedLeader('ALL');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <MapPin className="h-3 w-3" />
                  Location (ప్రాంతం)
                </label>
                <select
                  value={selectedLocation}
                  onChange={(e) => {
                    setSelectedLocation(e.target.value);
                    setSelectedLeader('ALL');
                  }}
                  className="font-telugu w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-medium text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="ALL" className="text-slate-900">
                    All Locations ({allLocations.length})
                  </option>
                  {allLocations.map((loc) => (
                    <option key={loc} value={loc} className="text-slate-900">
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <Award className="h-3 w-3" />
                  Local Leader (నాయకుడు)
                </label>
                <select
                  value={selectedLeader}
                  onChange={(e) => setSelectedLeader(e.target.value)}
                  className="font-telugu w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-medium text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="ALL" className="text-slate-900">
                    All Local Leaders ({leaders.length})
                  </option>
                  {leaders.map((l) => (
                    <option
                      key={l.leaderName}
                      value={l.leaderName}
                      className="text-slate-900"
                    >
                      {l.leaderName} ({l.totalFeedback})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Horizontal Swipeable Leader Cards on Mobile, Grid on Desktop */}
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Tap a Local Leader to filter people ({leaders.length})
            </h3>
            <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
              {leaders.map((leader) => {
                const isSelected = selectedLeader === leader.leaderName;
                const supPct = leader.totalFeedback
                  ? Math.round((leader.supportiveCount / leader.totalFeedback) * 100)
                  : 0;
                return (
                  <button
                    key={leader.leaderName}
                    type="button"
                    onClick={() =>
                      setSelectedLeader(isSelected ? 'ALL' : leader.leaderName)
                    }
                    className={`w-64 shrink-0 snap-start rounded-2xl border p-3.5 text-left transition-all active:scale-98 sm:w-auto ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                        : 'border-slate-200/90 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-telugu truncate text-sm font-bold text-slate-900">
                          {leader.leaderName}
                        </div>
                        <div className="font-telugu mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {leader.locations[0] || 'Area'}
                          </span>
                        </div>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isSelected
                            ? 'rotate-90 text-emerald-600'
                            : 'text-slate-400'
                        }`}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Users className="h-3.5 w-3.5 text-indigo-500" />
                        {leader.totalFeedback}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {leader.totalFeedback > 0
                          ? `${supPct}% Support`
                          : 'No calls yet'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact 3-column Mobile Stats Row */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 sm:justify-between">
                <span>People</span>
                <Users className="hidden h-4 w-4 text-indigo-500 sm:block" />
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                {stats.total}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 sm:justify-between">
                <span>Support</span>
                <ThumbsUp className="hidden h-4 w-4 text-emerald-500 sm:block" />
              </div>
              <div className="mt-1 text-xl font-extrabold text-emerald-600 sm:text-2xl">
                {stats.supportivePct}%
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-3 text-center sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 sm:justify-between">
                <span>Good Perf</span>
                <Award className="hidden h-4 w-4 text-sky-500 sm:block" />
              </div>
              <div className="mt-1 text-xl font-extrabold text-sky-600 sm:text-2xl">
                {stats.goodPerfPct}%
              </div>
            </div>
          </div>

          {/* Search & Sentiment Filter */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search citizen name, area, or summary..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 sm:flex">
              {(['All', 'Positive', 'Neutral', 'Negative'] as const).map(
                (item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSentimentFilter(item)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      sentimentFilter === item
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          </div>

          {/* List of People Who Gave Feedback */}
          <div>
            <h3 className="font-telugu mb-3 text-sm font-bold text-slate-800">
              {selectedLeader === 'ALL'
                ? `Citizen Feedback List (${filteredCards.length})`
                : `People Who Gave Feedback for ${selectedLeader} (${filteredCards.length})`}
            </h3>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading feedback cards...
              </div>
            ) : filteredCards.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Inbox className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  {cards.length === 0
                    ? 'No Citizen Feedback Yet'
                    : 'No Feedback for This Filter'}
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Switch to Citizen Call and press Ring to record a Telugu voice
                  feedback call.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onCopyCitizenLink(
                      selectedLocation !== 'ALL' ? selectedLocation : undefined,
                      selectedLeader !== 'ALL' ? selectedLeader : undefined
                    )
                  }
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                >
                  <PhoneCall className="h-4 w-4" />
                  Copy Citizen Test Link
                </button>
              </div>
            ) : (
              <div className="space-y-4">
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
