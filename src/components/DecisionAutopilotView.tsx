import React, { useState } from 'react';
import { Check, Plus, Sparkles, Trash2, Zap } from 'lucide-react';
import {
  AutopilotCategory,
  AutopilotRule,
  DecisionResolution,
  EnergyLevel,
  TaskItem,
} from '../types';

interface DecisionAutopilotViewProps {
  rules: AutopilotRule[];
  energyLevel: EnergyLevel;
  onAddRule: (rule: Omit<AutopilotRule, 'id' | 'ownerId'>) => Promise<void>;
  onToggleRule: (rule: AutopilotRule) => Promise<void>;
  onRecordRuleWin: (rule: AutopilotRule) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
  onSaveDecisionAsTask: (task: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
}

const QUICK_DILEMMAS = [
  {
    category: 'meals',
    label: 'Dinner after a 6pm meeting',
    prompt: 'Should I cook a balanced dinner from scratch or order quick takeout after my 6pm client call?',
  },
  {
    category: 'kids',
    label: 'Screen time vs guilt',
    prompt: 'Should I let my kids watch 30 minutes of a show while I finish two urgent emails without rushing?',
  },
  {
    category: 'work',
    label: 'Late-evening Slack/email',
    prompt: 'Should I reply to a non-urgent colleague message tonight at 8:30pm or schedule it for 8:30am tomorrow?',
  },
  {
    category: 'evening',
    label: 'Messy kitchen at bedtime',
    prompt: 'Do I stay up 30 minutes cleaning the whole kitchen or load the dishwasher and go to sleep early?',
  },
];

const CATEGORY_LABELS: Record<AutopilotCategory, string> = {
  meals: 'Meals & Groceries',
  kids: 'Kid Logistics',
  work: 'Work Boundaries',
  evening: 'Evening Reset',
  admin: 'Life Admin',
};

export function DecisionAutopilotView({
  rules,
  energyLevel,
  onAddRule,
  onToggleRule,
  onRecordRuleWin,
  onDeleteRule,
  onSaveDecisionAsTask,
}: DecisionAutopilotViewProps) {
  const [dilemma, setDilemma] = useState('');
  const [category, setCategory] = useState<AutopilotCategory>('meals');
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [resolution, setResolution] = useState<DecisionResolution | null>(null);
  const [savedToHub, setSavedToHub] = useState(false);

  const [triggerCondition, setTriggerCondition] = useState('');
  const [defaultDecision, setDefaultDecision] = useState('');
  const [ruleCategory, setRuleCategory] = useState<AutopilotCategory>('meals');

  async function handleResolve(e: React.FormEvent) {
    e.preventDefault();
    if (!dilemma.trim() || resolving) return;
    setResolving(true);
    setResolveError(null);
    setSavedToHub(false);

    try {
      const res = await fetch('/api/ai/decide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dilemma: dilemma.trim(),
          energyLevel,
          category,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not resolve decision.');
      setResolution(data);
    } catch (err) {
      setResolveError(err instanceof Error ? err.message : 'Unable to reach Decision Autopilot.');
    } finally {
      setResolving(false);
    }
  }

  async function handleSaveResolution() {
    if (!resolution || savedToHub) return;
    await onSaveDecisionAsTask({
      title: dilemma.trim().slice(0, 240),
      domain: ['work', 'family', 'self'].includes(resolution.domain) ? resolution.domain : 'family',
      method: 'autopilot',
      kind: 'decision',
      status: 'autopiloted',
      isTopThree: false,
      estimatedMinutes: 10,
      aiReasoning: resolution.scienceReason.slice(0, 500),
      autopilotChoice: resolution.choice.slice(0, 300),
    });
    setSavedToHub(true);
  }

  async function handleCreateRule(e: React.FormEvent) {
    e.preventDefault();
    if (!triggerCondition.trim() || !defaultDecision.trim()) return;
    await onAddRule({
      triggerCondition: triggerCondition.trim().slice(0, 200),
      defaultDecision: defaultDecision.trim().slice(0, 240),
      category: ruleCategory,
      enabled: true,
      timesSavedCount: 0,
    });
    setTriggerCondition('');
    setDefaultDecision('');
  }

  const totalTimesSaved = rules.reduce((acc, r) => acc + r.timesSavedCount, 0);

  return (
    <div className="space-y-8">
      {/* AI Effortless Decision Resolver */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-teal-700 mb-2">
            Satisficing Engine · Zero-Guilt Decision Relief
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight text-balance">
            Hand over any low-stakes dilemma—get an effortless, science-backed pick
          </h2>
          <p className="mt-2 text-sm text-stone-600 leading-relaxed">
            Your brain shouldn&apos;t burn high-grade executive fuel on minor daily choices. Tell Buoyant what&apos;s nagging you and let our Satisficing AI choose warmly for you.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {QUICK_DILEMMAS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setDilemma(item.prompt);
                setCategory(item.category as AutopilotCategory);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200/80 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleResolve} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              value={dilemma}
              onChange={(e) => setDilemma(e.target.value)}
              maxLength={600}
              placeholder="What small decision is draining your patience right now?"
              className="md:col-span-9 rounded-xl border border-stone-200 bg-[#FAFAF8] px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AutopilotCategory)}
              aria-label="Decision category"
              className="md:col-span-3 rounded-xl border border-stone-200 bg-[#FAFAF8] px-3 py-2.5 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            >
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-stone-500">
              Tailored to your current energy: <strong className="text-stone-800">{energyLevel}</strong>
            </span>
            <button
              type="submit"
              disabled={resolving || dilemma.trim().length < 2}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {resolving ? 'Deciding Effortlessly...' : 'Decide For Me'}
            </button>
          </div>
        </form>

        {resolveError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {resolveError}
          </div>
        )}

        {resolution && (
          <div className="mt-6 border border-orange-200 bg-orange-50/50 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-orange-700 mb-1">
                  Your Effortless Autopilot Pick
                </p>
                <h3 className="font-display text-xl font-bold text-stone-900">
                  {resolution.choice}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleSaveResolution}
                disabled={savedToHub}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                {savedToHub ? 'Saved to Calm Hub' : 'Save to Calm Hub'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-orange-200/70">
              <div>
                <p className="text-xs font-semibold text-stone-700 mb-1">Why Science Backs This</p>
                <p className="text-sm text-stone-700 leading-relaxed">{resolution.scienceReason}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-700 mb-1">2-Step Micro Action</p>
                <ul className="space-y-1 text-sm text-stone-700">
                  {resolution.microSteps.map((step, i) => (
                    <li key={i}>
                      {i + 1}. {step}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200/70 rounded-xl px-4 py-2.5">
              Permission Slip: {resolution.permissionSlip}
            </p>
          </div>
        )}
      </section>

      {/* If-Then Implementation Intentions Library */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900">
              If-Then Autopilot Rules
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              Pre-committed scripts (Gollwitzer Implementation Intentions) that fire automatically when chaos hits.
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold text-teal-700 font-mono-tabular">
              {totalTimesSaved}
            </p>
            <p className="text-xs text-stone-500">Decisions saved via rules</p>
          </div>
        </div>

        <form onSubmit={handleCreateRule} className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={triggerCondition}
            onChange={(e) => setTriggerCondition(e.target.value)}
            maxLength={200}
            placeholder="IF: e.g., It's 4pm and kids are cranky..."
            className="md:col-span-4 rounded-xl border border-stone-200 bg-[#FAFAF8] px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
          <input
            type="text"
            value={defaultDecision}
            onChange={(e) => setDefaultDecision(e.target.value)}
            maxLength={240}
            placeholder="THEN: e.g., Serve apple slices + cheese & take 10 min outside"
            className="md:col-span-5 rounded-xl border border-stone-200 bg-[#FAFAF8] px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
          <select
            value={ruleCategory}
            onChange={(e) => setRuleCategory(e.target.value as AutopilotCategory)}
            aria-label="Rule category"
            className="md:col-span-2 rounded-xl border border-stone-200 bg-[#FAFAF8] px-3 py-2 text-sm text-stone-700"
          >
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!triggerCondition.trim() || !defaultDecision.trim()}
            className="md:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </form>

        <div className="mt-6 divide-y divide-stone-200/80">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-stone-500">
                  <span className="font-medium text-stone-700">
                    {CATEGORY_LABELS[rule.category]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">Used {rule.timesSavedCount} times</span>
                  <span aria-hidden="true">·</span>
                  <span className={rule.enabled ? 'text-teal-700 font-medium' : 'text-stone-400'}>
                    {rule.enabled ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-sm text-stone-900">
                  <span className="font-semibold text-orange-700">If </span>
                  {rule.triggerCondition}
                  <span className="font-semibold text-teal-700"> → Then </span>
                  {rule.defaultDecision}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onRecordRuleWin(rule)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Use Rule (+1)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleRule(rule)}
                  className="px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  {rule.enabled ? 'Pause' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRule(rule.id)}
                  aria-label="Delete rule"
                  className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
