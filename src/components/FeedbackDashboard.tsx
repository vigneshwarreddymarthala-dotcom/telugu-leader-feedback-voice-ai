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
    return {
      total,
      supportivePct: total ? Math.round((supportive / total) * 100) : 0,
      goodPerfPct: total ? Math.round((goodPerf / total) * 100) : 0,
    };
  }, [filteredCards]);

  return (
    <div className="space-y-3.5">
      {/* Top Admin Section Buttons — Always Visible on Mobile & Desktop */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/80 p-1">
        <button
          type="button"
          onClick={() => onAdminSubTabChange('feedback')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
            adminSubTab === 'feedback'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Feedback ({cards.length})</span>
        </button>

        <button
          type="button"
          onClick={() => onAdminSubTabChange('locations')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
            adminSubTab === 'locations'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Locations ({regions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => onAdminSubTabChange('questions')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition sm:text-sm ${
            adminSubTab === 'questions'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ListChecks className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
          {/* Button-Driven Location & Leader Filter Card */}
          <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4">
            {/* Location Buttons */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3 w-3 text-emerald-600" />
                  Select Location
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
                      ? 'bg-slate-900 text-white'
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
                        ? 'bg-emerald-600 text-white shadow-xs'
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
                Select Leader
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedLeader('ALL')}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                    selectedLeader === 'ALL'
                      ? 'bg-slate-900 text-white'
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
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {l.name} ({l.count})
                  </button>
                ))}
              </div>
            </div>

            {/* Compact KPI Strip + Search Button */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
              <div className="flex items-center gap-3">
                <span>
                  <strong className="text-slate-900">{stats.total}</strong>{' '}
                  <span className="text-slate-500">People</span>
                </span>
                <span>
                  <strong className="text-emerald-600">{stats.supportivePct}%</strong>{' '}
                  <span className="text-slate-500">Support</span>
                </span>
                <span>
                  <strong className="text-sky-600">{stats.goodPerfPct}%</strong>{' '}
                  <span className="text-slate-500">Good</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowSearch((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  showSearch || search || sentimentFilter !== 'All'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Search</span>
              </button>
            </div>

            {showSearch && (
              <div className="space-y-2 border-t border-slate-100 pt-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search citizen name or summary..."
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
                Loading feedback cards...
              </div>
            ) : filteredCards.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Inbox className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  No Feedback Yet
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Share the Citizen link so people can record their voice feedback.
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
