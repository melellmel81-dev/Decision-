import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Feather,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CURATED_QUOTES, EBOOKS_LIBRARY, HERO_DESK_IMAGE } from '../data/books';
import { METHOD_LABELS } from '../data/science';
import {
  AutopilotRule,
  BookHighlight,
  DailyQuote,
  EnergyLevel,
  ScienceMethod,
  TaskDomain,
  TaskItem,
  TaskKind,
  TaskStatus,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface CalmHubViewProps {
  tasks: TaskItem[];
  rules: AutopilotRule[];
  highlights: BookHighlight[];
  savedQuotes: DailyQuote[];
  energyLevel: EnergyLevel;
  onChangeEnergy: (level: EnergyLevel) => void;
  onAddTasks: (items: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>[]) => Promise<void>;
  onUpdateTaskStatus: (id: string, status: TaskStatus, isTopThree?: boolean) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onSaveQuote: (quote: DailyQuote) => Promise<void>;
  onDeleteSavedQuote: (id: string) => Promise<void>;
  onLoadStarterDay: () => Promise<void>;
  onOpenReader: () => void;
  brainDumpInputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const SAMPLE_DUMPS = [
  {
    label: 'Chaotic Tuesday',
    text: 'Prep Q4 client deck slides, pick up soccer cleats before 5pm, figure out dinner tonight, reply to school newsletter form, schedule dentist checkup, reorganize hall closet',
  },
  {
    label: 'Sunday Night Reset',
    text: 'Pack Monday snacks for both kids, decide outfits for tomorrow morning, review Monday 9am meeting notes, order birthday gift for nephew, 15 min stretch before bed',
  },
];

export function CalmHubView({
  tasks,
  rules,
  highlights,
  savedQuotes,
  energyLevel,
  onChangeEnergy,
  onAddTasks,
  onUpdateTaskStatus,
  onDeleteTask,
  onSaveQuote,
  onDeleteSavedQuote,
  onLoadStarterDay,
  onOpenReader,
  brainDumpInputRef,
}: CalmHubViewProps) {
  const localRef = useRef<HTMLTextAreaElement | null>(null);
  const dumpRef = brainDumpInputRef ?? localRef;

  const [brainDump, setBrainDump] = useState('');
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageFeedback, setTriageFeedback] = useState<string | null>(null);

  const [quickTitle, setQuickTitle] = useState('');
  const [quickDomain, setQuickDomain] = useState<TaskDomain>('work');

  const [statusFilter, setStatusFilter] = useState<'all' | 'top3' | 'autopilot' | 'done'>('all');
  const [domainFilter, setDomainFilter] = useState<'all' | TaskDomain>('all');

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [customQuote, setCustomQuote] = useState<DailyQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const currentQuote = customQuote ?? CURATED_QUOTES[quoteIdx % CURATED_QUOTES.length];

  const stats = useMemo(() => {
    const active = tasks.filter((t) => t.status === 'active');
    const topThree = active.filter((t) => t.isTopThree);
    const autopiloted = tasks.filter((t) => t.status === 'autopiloted');
    const doneOrReleased = tasks.filter((t) => t.status === 'done' || t.status === 'released');
    const minutesReclaimed =
      autopiloted.length * 14 +
      tasks.filter((t) => t.status === 'released').reduce((acc, t) => acc + t.estimatedMinutes, 0) +
      rules.filter((r) => r.enabled).reduce((acc, r) => acc + r.timesSavedCount * 4, 0);

    // Cognitive load calculation: active un-prioritized decisions add more load than calm anchors
    const rawLoad =
      active.length * 11 +
      active.filter((t) => t.kind === 'decision').length * 9 -
      autopiloted.length * 8 -
      doneOrReleased.length * 5;
    const loadPercent = Math.max(12, Math.min(96, rawLoad));

    let loadLabel = 'Buoyant & Clear';
    if (loadPercent >= 70) loadLabel = 'Heavy — Let AI Offload';
    else if (loadPercent >= 45) loadLabel = 'Manageable Flow';

    return {
      activeCount: active.length,
      topThreeCount: topThree.length,
      autopilotedCount: autopiloted.length,
      doneCount: doneOrReleased.length,
      minutesReclaimed,
      loadPercent,
      loadLabel,
    };
  }, [tasks, rules]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (domainFilter !== 'all' && t.domain !== domainFilter) return false;
      if (statusFilter === 'top3') return t.status === 'active' && t.isTopThree;
      if (statusFilter === 'autopilot') return t.status === 'autopiloted';
      if (statusFilter === 'done') return t.status === 'done' || t.status === 'released';
      return true;
    });
  }, [tasks, statusFilter, domainFilter]);

  async function handleTriageSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!brainDump.trim() || triageLoading) return;
    setTriageLoading(true);
    setTriageError(null);
    setTriageFeedback(null);

    try {
      const activeRules = rules
        .filter((r) => r.enabled)
        .map((r) => ({ triggerCondition: r.triggerCondition, defaultDecision: r.defaultDecision }));

      const res = await fetch('/api/ai/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brainDump: brainDump.trim(),
          energyLevel,
          activeRules,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not sort tasks.');
      }

      const incomingItems = Array.isArray(data.items) ? data.items : [];
      if (incomingItems.length === 0) {
        throw new Error('AI returned no items. Try adding a bit more detail.');
      }

      const validDomains: TaskDomain[] = ['work', 'family', 'self'];
      const validMethods: ScienceMethod[] = ['do-first', 'two-minute', 'batch', 'autopilot', 'drop-guilt-free'];
      const validKinds: TaskKind[] = ['task', 'decision'];
      const validStatuses: TaskStatus[] = ['active', 'autopiloted', 'done', 'released'];

      const normalized: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>[] = incomingItems
        .slice(0, 8)
        .map((item: Record<string, unknown>) => {
          const domain = validDomains.includes(item.domain as TaskDomain)
            ? (item.domain as TaskDomain)
            : 'work';
          const method = validMethods.includes(item.method as ScienceMethod)
            ? (item.method as ScienceMethod)
            : 'batch';
          const kind = validKinds.includes(item.kind as TaskKind)
            ? (item.kind as TaskKind)
            : 'task';
          let status = validStatuses.includes(item.status as TaskStatus)
            ? (item.status as TaskStatus)
            : 'active';
          if (method === 'autopilot' && status === 'active') status = 'autopiloted';
          if (method === 'drop-guilt-free' && status === 'active') status = 'released';

          return {
            title: String(item.title || 'Untitled item').slice(0, 240),
            domain,
            method,
            kind,
            status,
            isTopThree: Boolean(item.isTopThree) && status === 'active',
            estimatedMinutes: Math.max(1, Math.min(240, Number(item.estimatedMinutes) || 10)),
            aiReasoning: item.aiReasoning ? String(item.aiReasoning).slice(0, 500) : undefined,
            autopilotChoice: item.autopilotChoice ? String(item.autopilotChoice).slice(0, 300) : undefined,
          };
        });

      await onAddTasks(normalized);
      const autoCount = normalized.filter((i) => i.status === 'autopiloted' || i.status === 'released').length;
      setTriageFeedback(
        `Sorted ${normalized.length} items cleanly—and handled ${autoCount} low-priority ${autoCount === 1 ? 'choice' : 'choices'} on autopilot so you don't have to!`,
      );
      setBrainDump('');
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setTriageLoading(false);
    }
  }

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await onAddTasks([
      {
        title: quickTitle.trim().slice(0, 240),
        domain: quickDomain,
        method: stats.topThreeCount < 3 ? 'do-first' : 'batch',
        kind: 'task',
        status: 'active',
        isTopThree: stats.topThreeCount < 3,
        estimatedMinutes: 15,
        aiReasoning: 'Added manually to your calm workspace.',
      },
    ]);
    setQuickTitle('');
  }

  async function handleGenerateAiQuote() {
    if (quoteLoading) return;
    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/ai/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          energyLevel,
          autopilotedCount: stats.autopilotedCount,
          completedCount: stats.doneCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate quote.');
      setCustomQuote({
        id: `ai_q_${Date.now()}`,
        quoteText: data.quoteText || CURATED_QUOTES[0].quoteText,
        author: data.author || 'Buoyant Daily Uplift',
        theme: data.theme || 'Effortless Focus',
        encouragement: data.encouragement,
      });
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Unable to fetch fresh uplift.');
    } finally {
      setQuoteLoading(false);
    }
  }

  const isQuoteAlreadySaved = savedQuotes.some(
    (q) => q.quoteText.toLowerCase() === currentQuote.quoteText.toLowerCase(),
  );

  return (
    <div className="space-y-8">
      {/* Hero Split: Daily Motivational Uplift + Editorial Desk Presence */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <p className="text-xs font-medium text-teal-700">
                Daily Uplift · {currentQuote.theme}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomQuote(null);
                    setQuoteIdx((prev) => (prev + 1) % CURATED_QUOTES.length);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Next Quote
                </button>
                <button
                  type="button"
                  onClick={handleGenerateAiQuote}
                  disabled={quoteLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-orange-700 bg-orange-50 hover:bg-orange-100 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {quoteLoading ? 'Refreshing...' : 'AI Uplift'}
                </button>
                <button
                  type="button"
                  onClick={() => !isQuoteAlreadySaved && onSaveQuote(currentQuote)}
                  disabled={isQuoteAlreadySaved}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 disabled:text-teal-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {isQuoteAlreadySaved ? 'Saved' : 'Save'}
                </button>
              </div>
            </div>

            {quoteError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">
                {quoteError}
              </p>
            )}

            <blockquote className="font-display text-2xl sm:text-3xl font-bold text-stone-900 leading-snug tracking-tight text-balance">
              &ldquo;{currentQuote.quoteText}&rdquo;
            </blockquote>
            <p className="mt-3 text-sm text-stone-500">
              — {currentQuote.author}
            </p>
            {currentQuote.encouragement && (
              <p className="mt-4 text-sm text-stone-700 leading-relaxed pt-4 border-t border-stone-200/80">
                {currentQuote.encouragement}
              </p>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-stone-500 mb-1.5">
                How is your mental fuel right now?
              </p>
              <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
                {(
                  [
                    { id: 'fumes', label: 'Running on Fumes' },
                    { id: 'steady', label: 'Steady' },
                    { id: 'energized', label: 'Energized' },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onChangeEnergy(lvl.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      energyLevel === lvl.id
                        ? 'bg-white text-stone-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-stone-500 max-w-xs">
              {energyLevel === 'fumes'
                ? 'Low-fuel mode: AI will aggressively auto-pilot & release non-essentials with zero guilt.'
                : energyLevel === 'steady'
                  ? 'Balanced mode: Top 3 anchors protected, small choices automated.'
                  : 'High-clarity mode: Great window for one meaningful creative anchor.'}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-stone-200 min-h-[260px]">
          <ResilientImage
            src={HERO_DESK_IMAGE}
            alt="Sunlit calm morning desk with coffee cup and linen planner"
            className="w-full h-full lg:h-full object-cover"
            fallbackTitle="Calm Morning Workspace"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-900/25 to-transparent flex flex-col justify-end p-6">
            <p className="text-xs font-medium text-amber-200 mb-1">
              Buoyant Science · Rule of 3
            </p>
            <p className="font-display text-xl font-bold text-white leading-snug text-balance">
              Protect three meaningful anchors. Put the rest on autopilot.
            </p>
          </div>
        </div>
      </section>

      {/* Full-width 4-Column Cognitive Load Strip */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y lg:divide-y-0 lg:divide-x divide-stone-200/80">
        <div className="pt-2 lg:pt-0">
          <p className="text-xs text-stone-500">Cognitive Load</p>
          <p className="mt-1 font-display text-2xl font-bold text-stone-900 font-mono-tabular">
            {stats.loadPercent}%
          </p>
          <p className="mt-1 text-xs font-medium text-teal-700">{stats.loadLabel}</p>
        </div>
        <div className="pt-2 lg:pt-0 lg:pl-6">
          <p className="text-xs text-stone-500">Today&apos;s Top 3 Anchors</p>
          <p className="mt-1 font-display text-2xl font-bold text-stone-900 font-mono-tabular">
            {stats.topThreeCount} / 3
          </p>
          <p className="mt-1 text-xs text-stone-500">Capped to prevent overwhelm</p>
        </div>
        <div className="pt-4 lg:pt-0 lg:pl-6">
          <p className="text-xs text-stone-500">Decisions Auto-Piloted</p>
          <p className="mt-1 font-display text-2xl font-bold text-orange-600 font-mono-tabular">
            {stats.autopilotedCount}
          </p>
          <p className="mt-1 text-xs text-stone-500">Low-priority choices handled</p>
        </div>
        <div className="pt-4 lg:pt-0 lg:pl-6">
          <p className="text-xs text-stone-500">Mental Bandwidth Reclaimed</p>
          <p className="mt-1 font-display text-2xl font-bold text-teal-700 font-mono-tabular">
            ~{stats.minutesReclaimed} min
          </p>
          <p className="mt-1 text-xs text-stone-500">Zero-guilt clarity gained</p>
        </div>
      </section>

      {/* AI Brain-Dump Auto-Categorizer */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900">
              AI Brain-Dump &amp; Decision Triage
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Drop everything swirling in your head—work deadlines, kid logistics, dinner dilemmas—and Buoyant sorts it using cognitive science.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_DUMPS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setBrainDump(sample.text)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200/70 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
              >
                Try: {sample.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleTriageSubmit} className="space-y-4">
          <textarea
            ref={dumpRef}
            value={brainDump}
            onChange={(e) => setBrainDump(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Example: Prep Q4 budget slides, buy birthday gift for Maya's classmate, figure out what to cook tonight, sign school permission slip, clean out inbox..."
            className="w-full rounded-xl border border-stone-200 bg-[#FAFAF8] px-4 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-stone-500">
              Active If-Then rules ({rules.filter((r) => r.enabled).length}) will automatically guide AI choices.
            </p>
            <button
              type="submit"
              disabled={triageLoading || brainDump.trim().length < 2}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-4 h-4" />
              {triageLoading ? 'Sorting & Lightening Load...' : 'Sort & Lighten Load'}
            </button>
          </div>
        </form>

        {triageError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {triageError}
          </div>
        )}
        {triageFeedback && (
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
            {triageFeedback}
          </div>
        )}
      </section>

      {/* Centralized Task & Decision Hub */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-stone-200">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900">
              Centralized Calm Queue
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              Pin up to 3 anchors for active focus, celebrate auto-piloted wins, or release low-impact items guilt-free.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'top3', label: 'Top 3' },
                  { id: 'autopilot', label: 'Auto-Piloted' },
                  { id: 'done', label: 'Done & Released' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
              {(
                [
                  { id: 'all', label: 'All Areas' },
                  { id: 'work', label: 'Work' },
                  { id: 'family', label: 'Family' },
                  { id: 'self', label: 'Self' },
                ] as const
              ).map((dom) => (
                <button
                  key={dom.id}
                  type="button"
                  onClick={() => setDomainFilter(dom.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    domainFilter === dom.id
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {dom.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Single-line Quick Add */}
        <form onSubmit={handleQuickAdd} className="mt-5 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            maxLength={240}
            placeholder="Quick add a single task..."
            className="flex-1 rounded-xl border border-stone-200 bg-[#FAFAF8] px-4 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
          />
          <select
            value={quickDomain}
            onChange={(e) => setQuickDomain(e.target.value as TaskDomain)}
            aria-label="Task domain"
            className="rounded-xl border border-stone-200 bg-[#FAFAF8] px-3 py-2 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          >
            <option value="work">Work Focus</option>
            <option value="family">Family &amp; Home</option>
            <option value="self">Self &amp; Recharge</option>
          </select>
          <button
            type="submit"
            disabled={!quickTitle.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </form>

        {/* Queue List */}
        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-display text-lg font-semibold text-stone-900">
              Your view is clear and calm
            </p>
            <p className="mt-1 text-sm text-stone-500 max-w-md mx-auto">
              Use the AI Brain-Dump above whenever thoughts start crowding in, or load a sample workday to explore how Buoyant prioritizes.
            </p>
            {tasks.length === 0 && (
              <button
                type="button"
                onClick={onLoadStarterDay}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 transition-colors"
              >
                Load Sample Work &amp; Family Day
              </button>
            )}
          </div>
        ) : (
          <div className="mt-5 divide-y divide-stone-200/80">
            {filteredTasks.map((task) => {
              const methodMeta = METHOD_LABELS[task.method];
              const domainLabel =
                task.domain === 'work'
                  ? 'Work Focus'
                  : task.domain === 'family'
                    ? 'Family & Home'
                    : 'Self & Care';
              const isFinished = task.status === 'done' || task.status === 'released';

              return (
                <div
                  key={task.id}
                  className="py-4 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-stone-50/70 px-3 -mx-3 rounded-xl transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      <span className="font-medium text-stone-700">{domainLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          task.method === 'autopilot'
                            ? 'font-medium text-orange-700'
                            : task.method === 'drop-guilt-free'
                              ? 'font-medium text-teal-700'
                              : ''
                        }
                      >
                        {methodMeta.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">~{task.estimatedMinutes} min</span>
                      {task.isTopThree && task.status === 'active' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-orange-600">Top 3 Anchor</span>
                        </>
                      )}
                      {task.status === 'released' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-teal-700">Released Guilt-Free</span>
                        </>
                      )}
                      {task.status === 'done' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-emerald-700">Completed</span>
                        </>
                      )}
                    </div>

                    <h3
                      className={`text-base font-semibold leading-snug ${
                        isFinished ? 'line-through text-stone-400' : 'text-stone-900'
                      }`}
                    >
                      {task.title}
                    </h3>

                    {task.autopilotChoice && (
                      <p className="text-sm text-orange-900 bg-orange-50/80 border border-orange-200/70 rounded-lg px-3 py-2">
                        <span className="font-semibold">Autopilot Choice: </span>
                        {task.autopilotChoice}
                      </p>
                    )}

                    {task.aiReasoning && (
                      <p className="text-xs text-stone-500 leading-relaxed">
                        {task.aiReasoning}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {task.status === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateTaskStatus(task.id, 'done', false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTaskStatus(task.id, task.status, !task.isTopThree)
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            task.isTopThree
                              ? 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                          {task.isTopThree ? 'Unpin' : 'Top 3'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateTaskStatus(task.id, 'released', false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                        >
                          <Feather className="w-3.5 h-3.5" />
                          Release
                        </button>
                      </>
                    )}

                    {task.status === 'autopiloted' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(task.id, 'done', false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Accept &amp; Done
                      </button>
                    )}

                    {isFinished && (
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(task.id, 'active', false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Integrated E-Book & Highlights Spotlight */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1">
              Integrated E-Book Reader · Science Micro-Library
            </p>
            <h2 className="font-display text-xl font-bold text-stone-900">
              Keep reading &amp; turn highlights into daily habits
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenReader}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Open E-Book Reader
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {EBOOKS_LIBRARY.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={onOpenReader}
                className="text-left border border-stone-200 rounded-xl p-4 bg-[#FAFAF8] hover:border-orange-300 transition-colors flex gap-4 items-center"
              >
                <div className="w-16 shrink-0 rounded-lg overflow-hidden border border-stone-200 aspect-[3/4]">
                  <ResilientImage
                    src={book.coverUrl}
                    alt={`${book.title} cover`}
                    className="w-full h-full object-cover"
                    fallbackTitle={book.title}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-stone-500 truncate">{book.author}</p>
                  <p className="font-display text-sm font-bold text-stone-900 leading-snug mt-0.5">
                    {book.title}
                  </p>
                  <p className="text-xs text-stone-600 line-clamp-2 mt-1">{book.subtitle}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-6 border border-stone-200 rounded-xl p-5 bg-[#FAFAF8]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-xs font-semibold text-stone-700">
                Latest Highlight &amp; Reflection
              </p>
              <span className="text-xs text-stone-500 font-mono-tabular">
                {highlights.length} total highlights
              </span>
            </div>
            {highlights[0] ? (
              <div className="space-y-2.5">
                <p className="text-sm text-stone-900 leading-relaxed">
                  <mark className="bg-amber-200/80 text-stone-900 rounded px-1">
                    &ldquo;{highlights[0].selectedText}&rdquo;
                  </mark>
                </p>
                {highlights[0].note && (
                  <p className="text-xs text-stone-600">
                    <span className="font-semibold text-stone-800">Note: </span>
                    {highlights[0].note}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-stone-500">
                Highlight any passage inside the E-Book Reader to save notes and convert them into actions.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Saved Quotes Shelf (only shown when user has saved favorites) */}
      {savedQuotes.length > 0 && (
        <section className="bg-white border border-stone-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-bold text-stone-900">
              Your Saved Uplift Quotes
            </h2>
            <span className="text-xs text-stone-500 font-mono-tabular">
              {savedQuotes.length} saved
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedQuotes.map((q) => (
              <div
                key={q.id}
                className="border border-stone-200 rounded-xl p-4 bg-[#FAFAF8] flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-teal-700 mb-1">{q.theme}</p>
                  <p className="text-sm font-medium text-stone-900 leading-relaxed">
                    &ldquo;{q.quoteText}&rdquo;
                  </p>
                  <p className="mt-1.5 text-xs text-stone-500">— {q.author}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSavedQuote(q.id)}
                  aria-label="Remove saved quote"
                  className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
