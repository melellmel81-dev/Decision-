export interface ScienceFramework {
  id: string;
  title: string;
  researchers: string;
  loadReduction: string;
  summary: string;
  parentWorkExample: string;
  actionLabel: string;
  targetTab: 'hub' | 'autopilot' | 'reader';
}

export const SCIENCE_FRAMEWORKS: ScienceFramework[] = [
  {
    id: 'decision_fatigue',
    title: 'Decision Fatigue & Prefrontal Reserve',
    researchers: 'Roy Baumeister & Jonathan Levav',
    loadReduction: 'Cuts ~35 daily micro-choices',
    summary:
      'Every low-stakes choice (dinner, outfits, minor emails) draws from the same cognitive fuel tank as high-stakes leadership and patient parenting.',
    parentWorkExample:
      'Automating weeknight dinners and morning kid logistics keeps your patience intact at 6:00 PM.',
    actionLabel: 'Open Decision Autopilot',
    targetTab: 'autopilot',
  },
  {
    id: 'zeigarnik_offload',
    title: 'Zeigarnik Effect & External Brain',
    researchers: 'Bluma Zeigarnik & E.J. Masicampo',
    loadReduction: 'Silences intrusive mental tabs',
    summary:
      'Unfinished loops keep firing background alerts in working memory until captured in a trusted system paired with a concrete next step.',
    parentWorkExample:
      'Dumping 7 scattered thoughts into Buoyant AI sorts them into calm buckets in under 5 seconds.',
    actionLabel: 'Try AI Brain-Dump Triage',
    targetTab: 'hub',
  },
  {
    id: 'implementation_intentions',
    title: 'If-Then Implementation Intentions',
    researchers: 'Peter Gollwitzer (NYU)',
    loadReduction: '3x faster follow-through under stress',
    summary:
      'Pre-wiring "If X happens, then I default to Y" eliminates on-the-spot willpower friction when you are tired or interrupted.',
    parentWorkExample:
      '"If a meeting lacks an agenda -> convert to async update" or "If 5:30 PM hits -> 15-min breakfast for dinner."',
    actionLabel: 'Customize If-Then Rules',
    targetTab: 'autopilot',
  },
  {
    id: 'satisficing',
    title: 'Satisficing Over Exhaustive Maximizing',
    researchers: 'Herbert Simon (Nobel Laureate) & Barry Schwartz',
    loadReduction: 'Slashes perfectionist guilt',
    summary:
      'Choosing the first option that satisfies your core values produces equal outcomes with vastly less stress and zero post-choice regret.',
    parentWorkExample:
      'Reserve perfection for your 3 daily anchors; joyfully accept "warm and good enough" everywhere else.',
    actionLabel: 'Read Chapter 2 in E-Book',
    targetTab: 'reader',
  },
];

export const METHOD_LABELS: Record<
  'do-first' | 'two-minute' | 'batch' | 'autopilot' | 'drop-guilt-free',
  { label: string; shortHint: string }
> = {
  'do-first': {
    label: 'Anchor Focus',
    shortHint: 'High-impact priority for your best energy',
  },
  'two-minute': {
    label: '2-Min Quick Win',
    shortHint: 'Do it immediately to clear mental noise',
  },
  batch: {
    label: 'Batch Block',
    shortHint: 'Group with similar admin to stop context-switching',
  },
  autopilot: {
    label: 'Auto-Piloted',
    shortHint: 'Low-stakes choice resolved effortlessly for you',
  },
  'drop-guilt-free': {
    label: 'Guilt-Free Release',
    shortHint: 'Intentionally dropped to protect your bandwidth',
  },
};
