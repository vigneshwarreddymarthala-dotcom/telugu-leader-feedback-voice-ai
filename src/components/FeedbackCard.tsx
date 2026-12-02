import { useState } from 'react';
import {
  Clock,
  Calendar,
  MapPin,
  Phone,
  Award,
  MessageSquareText,
  ChevronDown,
  ChevronUp,
  Volume2,
  ThumbsUp,
  ThumbsDown,
  MinusCircle,
  Sparkles,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import type { DisplayLang, FeedbackCardRecord } from '../types';
import { formatDuration } from '../utils/audio';

interface FeedbackCardProps {
  card: FeedbackCardRecord;
  displayLang: DisplayLang;
  defaultExpanded?: boolean;
  onDelete?: (id: string) => void;
  highlightNew?: boolean;
}

export function FeedbackCard({
  card,
  displayLang,
  defaultExpanded = false,
  onDelete,
  highlightNew = false,
}: FeedbackCardProps) {
  const [qaOpen, setQaOpen] = useState(defaultExpanded);

  const startedDate = new Date(card.startedAt || card.createdAt);
  const dateStr = startedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = startedDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const supportBadge =
    card.supportStatus === 'Supportive'
      ? {
          bg: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
          icon: ThumbsUp,
          label: 'Supportive · మద్దతు ఉంది',
        }
      : card.supportStatus === 'Not Supportive'
        ? {
            bg: 'bg-rose-50 text-rose-700 ring-rose-200',
            icon: ThumbsDown,
            label: 'Not Supportive · మద్దతు లేదు',
          }
        : {
            bg: 'bg-amber-50 text-amber-700 ring-amber-200',
            icon: MinusCircle,
            label: 'Mixed Support · మిశ్రమం',
          };

  const SupportIcon = supportBadge.icon;

  const perfColor =
    card.performanceRating === 'Good'
      ? 'bg-sky-50 text-sky-700 ring-sky-200'
      : card.performanceRating === 'Poor'
        ? 'bg-rose-50 text-rose-700 ring-rose-200'
        : 'bg-slate-100 text-slate-700 ring-slate-200';

  const sentimentColor =
    card.sentiment === 'Positive'
      ? 'bg-emerald-500'
      : card.sentiment === 'Negative'
        ? 'bg-rose-500'
        : 'bg-amber-500';

  const initials = (card.confirmedName || card.profile.name || 'U')
    .replace(/\(.*?\)/g, '')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-white shadow-xs transition-all ${
        highlightNew
          ? 'border-emerald-300 ring-2 ring-emerald-500/20'
          : 'border-slate-200/90 hover:border-slate-300'
      }`}
    >
      {/* Top accent bar */}
      <div className={`h-1.5 w-full ${sentimentColor}`} />

      <div className="p-5 sm:p-6">
        {/* Header: Name, Details, Timing */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-sm font-bold text-white shadow-xs">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-telugu text-lg font-bold text-slate-900">
                  {card.confirmedName || card.profile.name}
                </h3>
                {highlightNew && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    New Card
                  </span>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-telugu">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {card.confirmedArea || card.profile.area}
                </span>
                {card.profile.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {card.profile.phone}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 font-telugu">
                  <Award className="h-3.5 w-3.5 text-emerald-600" />
                  Leader:{' '}
                  <strong className="font-semibold text-slate-700">
                    {card.profile.leaderName}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Timing & Delete */}
          <div className="flex items-center gap-2">
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {dateStr}
              </span>
              <span className="text-slate-300">·</span>
              <span>{timeStr}</span>
              <span className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <Clock className="h-3.5 w-3.5 text-emerald-600" />
                {formatDuration(card.durationSec)}
              </span>
            </div>

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(card.id)}
                title="Delete feedback card"
                className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Status Badges */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${supportBadge.bg}`}
          >
            <SupportIcon className="h-3.5 w-3.5" />
            {supportBadge.label}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${perfColor}`}
          >
            Performance: {card.performanceRating}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
            Sentiment: {card.sentiment}
          </span>
        </div>

        {/* AI Summary Box */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Call Summary (సారాంశం)
          </div>

          {(displayLang === 'both' || displayLang === 'telugu') && (
            <p className="font-telugu text-sm leading-relaxed font-medium text-slate-800">
              {card.summaryTelugu}
            </p>
          )}
          {(displayLang === 'both' || displayLang === 'english') && (
            <p
              className={`text-sm leading-relaxed text-slate-600 ${
                displayLang === 'both' ? 'mt-1.5 border-t border-slate-200/70 pt-1.5' : ''
              }`}
            >
              {card.summaryEnglish}
            </p>
          )}

          {card.keyTopics && card.keyTopics.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {card.keyTopics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-lg bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200"
                >
                  #{topic}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Q & A Toggle Button */}
        <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-slate-500">
            {card.qaItems.length} questions answered ·{' '}
            {card.qaItems.filter((q) => q.hasAudio).length} voice recordings saved
          </span>

          <button
            type="button"
            onClick={() => setQaOpen((prev) => !prev)}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all active:scale-98 sm:w-auto sm:py-2 ${
              qaOpen
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/20 hover:bg-emerald-700'
            }`}
          >
            <MessageSquareText className="h-4 w-4" />
            <span>Q &amp; A ({card.qaItems.length})</span>
            {qaOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Expandable Q & A Section */}
        {qaOpen && (
          <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Recorded Questions &amp; Answers (ప్రశ్నలు &amp; సమాధానాలు)
              </h4>
            </div>

            {card.qaItems.map((item, idx) => (
              <div
                key={`${card.id}-qa-${idx}`}
                className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
              >
                {/* Question */}
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/70">
                    Q{idx + 1}
                  </span>
                  <div className="flex-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                      {item.labelEnglish} · {item.labelTelugu}
                    </span>
                    {(displayLang === 'both' || displayLang === 'telugu') && (
                      <p className="font-telugu mt-0.5 text-sm font-semibold text-slate-800">
                        {item.questionTelugu}
                      </p>
                    )}
                    {(displayLang === 'both' || displayLang === 'english') && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.questionEnglish}
                      </p>
                    )}
                  </div>
                </div>

                {/* Person's Answer */}
                <div className="mt-3 ml-8 rounded-xl bg-emerald-50/60 p-3 ring-1 ring-emerald-200/60">
                  <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Answer (సమాధానం)
                  </div>
                  {(displayLang === 'both' || displayLang === 'telugu') && (
                    <p className="font-telugu text-sm font-medium text-slate-900">
                      {item.answerTelugu}
                    </p>
                  )}
                  {(displayLang === 'both' || displayLang === 'english') && (
                    <p
                      className={`text-xs text-slate-600 ${
                        displayLang === 'both' ? 'mt-1' : 'text-sm text-slate-800'
                      }`}
                    >
                      {item.answerEnglish}
                    </p>
                  )}

                  {/* Voice Recording Audio Player */}
                  {item.hasAudio && item.audioUrl && (
                    <div className="mt-3 flex flex-col gap-1.5 border-t border-emerald-200/60 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Recorded Voice</span>
                        {item.audioDurationSec > 0 && (
                          <span className="text-emerald-600">
                            ({formatDuration(item.audioDurationSec)})
                          </span>
                        )}
                      </div>
                      <audio
                        controls
                        playsInline
                        preload="metadata"
                        src={item.audioUrl}
                        className="h-9 w-full max-w-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
