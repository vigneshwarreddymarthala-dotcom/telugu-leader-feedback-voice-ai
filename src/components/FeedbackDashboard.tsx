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

export function FeedbackDashboard({
  cards,
  loading,
  displayLang,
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
  const [showFilters, setShowFilters] = useState(false);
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
    return {
      total,
      supportivePct: total ? Math.round((supportive / total) * 100) : 0,
      goodPerfPct: total ? Math.round((goodPerf / total) * 100) : 0,
    };
  }, [filteredCards]);

  return (
    <div className="space-y-4">
      {/* Desktop-only segmented switch (mobile uses fixed bottom bar to save vertical space!) */}
      <div className="hidden grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/70 p-1 sm:grid">
        <button
          type="button"
          onClick={() => onAdminSubTabChange('feedback')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
            adminSubTab === 'feedback'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Feedback ({cards.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onAdminSubTabChange('locations')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
            adminSubTab === 'locations'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MapPin className="h-4 w-4" />
          <span>Locations &amp; Leaders ({regions.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onAdminSubTabChange('questions')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
            adminSubTab === 'questions'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ListChecks className="h-4 w-4" />
          <span>Questions ({questionTemplates.length})</span>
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
          {/* Compact Single-Card Admin Filter Bar (First Feedback Card visible right below on mobile!) */}
          <section className="rounded-2xl border border-slate-200/90 bg-slate-900 p-3.5 text-white shadow-sm sm:p-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <MapPin className="h-3 w-3" />
                  Location
                </label>
                <select
                  value={selectedLocation}
                  onChange={(e) => {
                    setSelectedLocation(e.target.value);
                    setSelectedLeader('ALL');
                  }}
                  className="font-telugu w-full rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none sm:text-sm"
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
                  Local Leader
                </label>
                <select
                  value={selectedLeader}
                  onChange={(e) => setSelectedLeader(e.target.value)}
                  className="font-telugu w-full rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none sm:text-sm"
                >
                  <option value="ALL" className="text-slate-900">
                    All Leaders ({leaderOptions.length})
                  </option>
                  {leaderOptions.map((l) => (
                    <option key={l.name} value={l.name} className="text-slate-900">
                      {l.name} ({l.count})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Compact KPI Strip + Search Toggle */}
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
              <div className="flex items-center gap-3">
                <span>
                  <strong className="text-white">{stats.total}</strong>{' '}
                  <span className="text-slate-400">People</span>
                </span>
                <span>
                  <strong className="text-emerald-400">{stats.supportivePct}%</strong>{' '}
                  <span className="text-slate-400">Support</span>
                </span>
                <span>
                  <strong className="text-sky-400">{stats.goodPerfPct}%</strong>{' '}
                  <span className="text-slate-400">Good</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {(selectedLocation !== 'ALL' || selectedLeader !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLocation('ALL');
                      setSelectedLeader('ALL');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold text-white"
                  >
                    <X className="h-3 w-3" />
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowFilters((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    showFilters || search || sentimentFilter !== 'All'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>Filter</span>
                </button>
              </div>
            </div>

            {showFilters && (
              <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search citizen name or summary..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-white/10 py-2 pr-3 pl-8 text-xs text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['All', 'Positive', 'Neutral', 'Negative'] as const).map(
                    (item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSentimentFilter(item)}
                        className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                          sentimentFilter === item
                            ? 'bg-white text-slate-900'
                            : 'bg-white/10 text-slate-300'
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

          {/* List of People Who Gave Feedback */}
          <div>
            <h3 className="font-telugu mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              {selectedLeader === 'ALL'
                ? `Citizen Feedback List (${filteredCards.length})`
                : `People Who Gave Feedback for ${selectedLeader} (${filteredCards.length})`}
            </h3>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading feedback cards...
              </div>
            ) : filteredCards.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Inbox className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  No Feedback Yet for This Selection
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Share the Citizen link so people in this location can record their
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
