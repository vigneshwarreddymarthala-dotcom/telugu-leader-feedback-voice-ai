import { useMemo, useState } from 'react';
import {
  Search,
  PhoneCall,
  ThumbsUp,
  Award,
  MessageSquare,
  Inbox,
} from 'lucide-react';
import type { DisplayLang, FeedbackCardRecord } from '../types';
import { FeedbackCard } from './FeedbackCard';

interface FeedbackDashboardProps {
  cards: FeedbackCardRecord[];
  loading: boolean;
  displayLang: DisplayLang;
  onDeleteCard: (id: string) => void;
  onStartNewCall: () => void;
}

export function FeedbackDashboard({
  cards,
  loading,
  displayLang,
  onDeleteCard,
  onStartNewCall,
}: FeedbackDashboardProps) {
  const [search, setSearch] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<
    'All' | 'Positive' | 'Neutral' | 'Negative'
  >('All');

  const stats = useMemo(() => {
    const total = cards.length;
    const supportive = cards.filter((c) => c.supportStatus === 'Supportive').length;
    const goodPerf = cards.filter((c) => c.performanceRating === 'Good').length;
    return {
      total,
      supportivePct: total ? Math.round((supportive / total) * 100) : 0,
      goodPerfPct: total ? Math.round((goodPerf / total) * 100) : 0,
    };
  }, [cards]);

  const filtered = useMemo(() => {
    return cards.filter((card) => {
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
  }, [cards, search, sentimentFilter]);

  return (
    <div className="space-y-6">
      {/* Stats Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Feedback Calls</span>
            <MessageSquare className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {stats.total}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Leader Supportive</span>
            <ThumbsUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600">
            {stats.supportivePct}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Rated Performance Good</span>
            <Award className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-sky-600">
            {stats.goodPerfPct}%
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by citizen name, area, leader, or summary..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          {(['All', 'Positive', 'Neutral', 'Negative'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setSentimentFilter(item)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                sentimentFilter === item
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Cards List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading feedback cards...
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Inbox className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            {cards.length === 0 ? 'No Feedback Cards Yet' : 'No Matching Cards'}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {cards.length === 0
              ? 'Start a Telugu voice call by tapping Ring. After answering the questions, your Feedback Card with Q&A and audio recordings will appear here.'
              : 'Try clearing your search or changing the sentiment filter.'}
          </p>
          {cards.length === 0 && (
            <button
              type="button"
              onClick={onStartNewCall}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <PhoneCall className="h-4 w-4" />
              Start First Voice Call
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((card) => (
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
  );
}
