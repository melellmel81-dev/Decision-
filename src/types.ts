export type EnergyLevel = 'fumes' | 'steady' | 'energized';
export type TaskDomain = 'work' | 'family' | 'self';
export type ScienceMethod =
  | 'do-first'
  | 'two-minute'
  | 'batch'
  | 'autopilot'
  | 'drop-guilt-free';
export type TaskKind = 'task' | 'decision';
export type TaskStatus = 'active' | 'autopiloted' | 'done' | 'released';
export type AutopilotCategory = 'meals' | 'kids' | 'work' | 'evening' | 'admin';
export type HighlightColor = 'sunshine' | 'mint' | 'sky';
export type WorkspaceTab = 'hub' | 'autopilot' | 'reader' | 'science';

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MAX: 100,
  TASK_TITLE_MAX: 240,
  AI_REASONING_MAX: 500,
  AUTOPILOT_CHOICE_MAX: 300,
  TRIGGER_MAX: 200,
  DEFAULT_DECISION_MAX: 240,
  HIGHLIGHT_TEXT_MAX: 1200,
  HIGHLIGHT_NOTE_MAX: 1000,
  QUOTE_TEXT_MAX: 500,
  QUOTE_AUTHOR_MAX: 120,
  QUOTE_THEME_MAX: 60,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  energyLevel: EnergyLevel;
  dailyAnchorLimit: number;
}

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  domain: TaskDomain;
  method: ScienceMethod;
  kind: TaskKind;
  status: TaskStatus;
  isTopThree: boolean;
  estimatedMinutes: number;
  aiReasoning?: string;
  autopilotChoice?: string;
  createdAtMs: number;
}

export interface AutopilotRule {
  id: string;
  ownerId: string;
  triggerCondition: string;
  defaultDecision: string;
  category: AutopilotCategory;
  enabled: boolean;
  timesSavedCount: number;
}

export interface BookHighlight {
  id: string;
  ownerId: string;
  bookId: string;
  chapterId: string;
  paragraphIndex: number;
  selectedText: string;
  color: HighlightColor;
  note: string;
  convertedTaskId?: string;
  createdAtMs: number;
}

export interface DailyQuote {
  id: string;
  quoteText: string;
  author: string;
  theme: string;
  encouragement?: string;
}

export interface EBookChapter {
  id: string;
  numberLabel: string;
  title: string;
  readMinutes: number;
  keyTakeaway: string;
  paragraphs: string[];
}

export interface EBook {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  coverUrl: string;
  description: string;
  chapters: EBookChapter[];
}

export interface DecisionResolution {
  choice: string;
  scienceReason: string;
  microSteps: string[];
  permissionSlip: string;
  domain: TaskDomain;
}
