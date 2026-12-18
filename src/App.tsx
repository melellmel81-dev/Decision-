import { useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  BookOpen,
  Brain,
  Cloud,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { CalmHubView } from './components/CalmHubView';
import { DecisionAutopilotView } from './components/DecisionAutopilotView';
import { EBookReaderView } from './components/EBookReaderView';
import { ResilientImage } from './components/ResilientImage';
import { SciencePlaybookView } from './components/SciencePlaybookView';
import {
  CURATED_QUOTES,
  DEFAULT_AVATAR_IMAGE,
  EBOOKS_LIBRARY,
  STARTER_RULES,
  STARTER_TASKS,
} from './data/books';
import { auth, googleProvider } from './firebase';
import {
  createAutopilotRule,
  createHighlight,
  createTask,
  createTasksBatch,
  deleteAutopilotRule,
  deleteHighlight,
  deleteSavedQuote,
  deleteTask,
  ensureUserProfile,
  markHighlightConverted,
  saveQuote,
  seedStarterWorkspaceIfRequested,
  subscribeAutopilotRules,
  subscribeHighlights,
  subscribeSavedQuotes,
  subscribeTasks,
  updateAutopilotRule,
  updateHighlightNote,
  updateTaskStatus,
  updateUserEnergy,
} from './services/firestoreService';
import {
  AutopilotRule,
  BookHighlight,
  DailyQuote,
  EnergyLevel,
  HighlightColor,
  TaskItem,
  TaskStatus,
  WorkspaceTab,
} from './types';

const GUEST_STORAGE_KEY = 'buoyant_guest_workspace_v1';

interface GuestStore {
  energyLevel: EnergyLevel;
  tasks: TaskItem[];
  rules: AutopilotRule[];
  highlights: BookHighlight[];
  savedQuotes: DailyQuote[];
}

function buildInitialGuestStore(): GuestStore {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GuestStore;
      if (Array.isArray(parsed.tasks) && Array.isArray(parsed.rules)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean starter data
  }

  return {
    energyLevel: 'steady',
    tasks: STARTER_TASKS.map((t) => ({ ...t, ownerId: 'guest' })),
    rules: STARTER_RULES.map((r) => ({ ...r, ownerId: 'guest' })),
    highlights: [
      {
        id: 'starter_hl_1',
        ownerId: 'guest',
        bookId: EBOOKS_LIBRARY[0].id,
        chapterId: EBOOKS_LIBRARY[0].chapters[0].id,
        paragraphIndex: 2,
        selectedText:
          'they ruthlessly automate low-impact choices early so their best judgment remains intact for the moments that actually matter',
        color: 'sunshine',
        note: 'Set up weekday dinner autopilot so 5:30 PM feels peaceful with the kids.',
        createdAtMs: Date.now() - 1000000,
      },
    ],
    savedQuotes: [CURATED_QUOTES[0]],
  };
}

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'hub', label: 'Calm Hub', icon: LayoutDashboard },
  { id: 'autopilot', label: 'Decision Autopilot', icon: Wand2 },
  { id: 'reader', label: 'E-Book Reader', icon: BookOpen },
  { id: 'science', label: 'Science & Free Plan', icon: Brain },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('hub');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [guestStore, setGuestStore] = useState<GuestStore>(buildInitialGuestStore);

  const [cloudEnergy, setCloudEnergy] = useState<EnergyLevel>('steady');
  const [cloudTasks, setCloudTasks] = useState<TaskItem[]>([]);
  const [cloudRules, setCloudRules] = useState<AutopilotRule[]>([]);
  const [cloudHighlights, setCloudHighlights] = useState<BookHighlight[]>([]);
  const [cloudQuotes, setCloudQuotes] = useState<DailyQuote[]>([]);
  const [cloudLoadedOnce, setCloudLoadedOnce] = useState(false);

  const brainDumpInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Persist guest changes locally until signed in
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestStore));
      } catch {
        // Ignore quota limits
      }
    }
  }, [guestStore, user]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const profile = await ensureUserProfile(
            nextUser.uid,
            nextUser.displayName || 'Buoyant Member',
          );
          setCloudEnergy(profile.energyLevel);
        } catch (err) {
          console.error('Profile init error:', err);
        }
      } else {
        setCloudLoadedOnce(false);
      }
    });
    return unsub;
  }, []);

  // Firestore real-time subscriptions gated on authReady & user.uid
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubTasks = subscribeTasks(uid, (items) => {
      setCloudTasks(items);
      setCloudLoadedOnce(true);
    });
    const unsubRules = subscribeAutopilotRules(uid, setCloudRules);
    const unsubHighlights = subscribeHighlights(uid, setCloudHighlights);
    const unsubQuotes = subscribeSavedQuotes(uid, setCloudQuotes);

    return () => {
      unsubTasks();
      unsubRules();
      unsubHighlights();
      unsubQuotes();
    };
  }, [authReady, uid]);

  async function handleSignIn() {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setActiveTab('hub');
  }

  const isSignedIn = Boolean(user);
  const tasks = isSignedIn ? cloudTasks : guestStore.tasks;
  const rules = isSignedIn ? cloudRules : guestStore.rules;
  const highlights = isSignedIn ? cloudHighlights : guestStore.highlights;
  const savedQuotes = isSignedIn ? cloudQuotes : guestStore.savedQuotes;
  const energyLevel = isSignedIn ? cloudEnergy : guestStore.energyLevel;

  async function handleChangeEnergy(level: EnergyLevel) {
    if (user) {
      setCloudEnergy(level);
      await updateUserEnergy(user.uid, level);
    } else {
      setGuestStore((prev) => ({ ...prev, energyLevel: level }));
    }
  }

  async function handleAddTasks(
    items: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>[],
  ) {
    if (user) {
      await createTasksBatch(user.uid, items);
    } else {
      const now = Date.now();
      const created: TaskItem[] = items.map((t, idx) => ({
        ...t,
        id: `guest_t_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: 'guest',
        createdAtMs: now - idx,
      }));
      setGuestStore((prev) => ({
        ...prev,
        tasks: [...created, ...prev.tasks],
      }));
    }
  }

  async function handleUpdateTaskStatus(
    id: string,
    status: TaskStatus,
    isTopThree?: boolean,
  ) {
    if (user) {
      await updateTaskStatus(id, status, isTopThree);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id
            ? {
                ...t,
                status,
                isTopThree: typeof isTopThree === 'boolean' ? isTopThree : t.isTopThree,
              }
            : t,
        ),
      }));
    }
  }

  async function handleDeleteTask(id: string) {
    if (user) {
      await deleteTask(id);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
    }
  }

  async function handleAddRule(rule: Omit<AutopilotRule, 'id' | 'ownerId'>) {
    if (user) {
      await createAutopilotRule(user.uid, rule);
    } else {
      const created: AutopilotRule = {
        ...rule,
        id: `guest_r_${Date.now()}`,
        ownerId: 'guest',
      };
      setGuestStore((prev) => ({ ...prev, rules: [created, ...prev.rules] }));
    }
  }

  async function handleToggleRule(rule: AutopilotRule) {
    if (user) {
      await updateAutopilotRule(rule.id, {
        enabled: !rule.enabled,
        timesSavedCount: rule.timesSavedCount,
      });
    } else {
      setGuestStore((prev) => ({
        ...prev,
        rules: prev.rules.map((r) =>
          r.id === rule.id ? { ...r, enabled: !r.enabled } : r,
        ),
      }));
    }
  }

  async function handleRecordRuleWin(rule: AutopilotRule) {
    if (user) {
      await updateAutopilotRule(rule.id, {
        enabled: rule.enabled,
        timesSavedCount: rule.timesSavedCount + 1,
      });
    } else {
      setGuestStore((prev) => ({
        ...prev,
        rules: prev.rules.map((r) =>
          r.id === rule.id ? { ...r, timesSavedCount: r.timesSavedCount + 1 } : r,
        ),
      }));
    }
  }

  async function handleDeleteRule(ruleId: string) {
    if (user) {
      await deleteAutopilotRule(ruleId);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        rules: prev.rules.filter((r) => r.id !== ruleId),
      }));
    }
  }

  async function handleCreateHighlight(
    input: Omit<BookHighlight, 'id' | 'ownerId' | 'createdAtMs'>,
  ): Promise<string> {
    if (user) {
      return await createHighlight(user.uid, input);
    }
    const id = `guest_hl_${Date.now()}`;
    const created: BookHighlight = {
      ...input,
      id,
      ownerId: 'guest',
      createdAtMs: Date.now(),
    };
    setGuestStore((prev) => ({
      ...prev,
      highlights: [created, ...prev.highlights],
    }));
    return id;
  }

  async function handleUpdateHighlight(
    id: string,
    color: HighlightColor,
    note: string,
  ) {
    if (user) {
      await updateHighlightNote(id, color, note);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        highlights: prev.highlights.map((h) =>
          h.id === id ? { ...h, color, note } : h,
        ),
      }));
    }
  }

  async function handleDeleteHighlight(id: string) {
    if (user) {
      await deleteHighlight(id);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        highlights: prev.highlights.filter((h) => h.id !== id),
      }));
    }
  }

  async function handleConvertHighlightToTask(
    highlightId: string,
    task: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>,
  ) {
    if (user) {
      const taskId = await createTask(user.uid, task);
      await markHighlightConverted(highlightId, taskId);
    } else {
      const taskId = `guest_t_${Date.now()}`;
      setGuestStore((prev) => ({
        ...prev,
        tasks: [
          { ...task, id: taskId, ownerId: 'guest', createdAtMs: Date.now() },
          ...prev.tasks,
        ],
        highlights: prev.highlights.map((h) =>
          h.id === highlightId ? { ...h, convertedTaskId: taskId } : h,
        ),
      }));
    }
  }

  async function handleSaveQuote(quote: DailyQuote) {
    if (user) {
      await saveQuote(user.uid, quote);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        savedQuotes: [{ ...quote, id: `guest_q_${Date.now()}` }, ...prev.savedQuotes],
      }));
    }
  }

  async function handleDeleteSavedQuote(id: string) {
    if (user) {
      await deleteSavedQuote(id);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        savedQuotes: prev.savedQuotes.filter((q) => q.id !== id),
      }));
    }
  }

  async function handleLoadStarterDay() {
    if (user) {
      await seedStarterWorkspaceIfRequested(user.uid, STARTER_TASKS, STARTER_RULES);
    } else {
      setGuestStore((prev) => ({
        ...prev,
        tasks: STARTER_TASKS.map((t) => ({ ...t, ownerId: 'guest' })),
        rules:
          prev.rules.length > 0
            ? prev.rules
            : STARTER_RULES.map((r) => ({ ...r, ownerId: 'guest' })),
      }));
    }
  }

  function handlePrimaryTopAction() {
    if (!isSignedIn) {
      handleSignIn();
      return;
    }
    setActiveTab('hub');
    setTimeout(() => {
      brainDumpInputRef.current?.focus();
    }, 60);
  }

  const currentNavLabel =
    NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Calm Hub';

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-stone-900 flex">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-stone-200 px-5 py-6 justify-between">
        <div>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('hub');
            }}
            className="font-display text-2xl font-bold tracking-tight text-stone-900 whitespace-nowrap block mb-8"
          >
            Buoyant
          </a>

          <nav className="space-y-1.5" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-orange-50 text-orange-700 font-semibold'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account & Cloud Sync Footer */}
        <div className="pt-5 border-t border-stone-200 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-stone-200 shrink-0">
              <ResilientImage
                src={user?.photoURL || DEFAULT_AVATAR_IMAGE}
                alt={user?.displayName || 'Workspace Member'}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-900 truncate">
                {user?.displayName || 'Instant Workspace'}
              </p>
              <p className="text-xs text-stone-500 truncate">
                {user ? 'Cloud Sync Active' : 'Free Local Mode'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Cloud className="w-3.5 h-3.5" />
              {authBusy ? 'Connecting...' : 'Sign In to Sync Free'}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-stone-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[80vw] bg-white h-full p-6 flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="font-display text-2xl font-bold text-stone-900">
                  Buoyant
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation"
                  className="p-2 rounded-lg text-stone-500 hover:bg-stone-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        isActive
                          ? 'bg-orange-50 text-orange-700 font-semibold'
                          : 'text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-stone-200">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-medium text-stone-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  Sign In to Sync Free
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header Bar (Strict 3-zone / Breadcrumb + Single CTA) */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAFAF8]/95 backdrop-blur border-b border-stone-200 px-4 sm:px-8 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 rounded-lg text-stone-600 hover:bg-stone-200/60"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-display font-bold text-stone-900 lg:hidden">
                Buoyant
              </span>
              <span className="text-stone-400 lg:hidden">/</span>
              <span className="text-stone-500 hidden lg:inline">Workspace</span>
              <span className="text-stone-400 hidden lg:inline">/</span>
              <span className="font-semibold text-stone-900 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrimaryTopAction}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
          >
            {isSignedIn ? (
              <>
                <Plus className="w-3.5 h-3.5" />
                Quick Brain Dump
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Start Syncing Free
              </>
            )}
          </button>
        </header>

        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-4">
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="text-xs font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Optional one-click starter seed prompt when a signed-in account starts fresh */}
          {user && cloudLoadedOnce && tasks.length === 0 && rules.length === 0 && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  Welcome to your fresh cloud workspace!
                </p>
                <p className="text-xs text-stone-600">
                  Load our starter work-and-family tasks &amp; If-Then rules, or jump straight into your own AI brain dump.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadStarterDay}
                className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                Load Starter Templates
              </button>
            </div>
          )}

          {activeTab === 'hub' && (
            <CalmHubView
              tasks={tasks}
              rules={rules}
              highlights={highlights}
              savedQuotes={savedQuotes}
              energyLevel={energyLevel}
              onChangeEnergy={handleChangeEnergy}
              onAddTasks={handleAddTasks}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onDeleteTask={handleDeleteTask}
              onSaveQuote={handleSaveQuote}
              onDeleteSavedQuote={handleDeleteSavedQuote}
              onLoadStarterDay={handleLoadStarterDay}
              onOpenReader={() => setActiveTab('reader')}
              brainDumpInputRef={brainDumpInputRef}
            />
          )}

          {activeTab === 'autopilot' && (
            <DecisionAutopilotView
              rules={rules}
              energyLevel={energyLevel}
              onAddRule={handleAddRule}
              onToggleRule={handleToggleRule}
              onRecordRuleWin={handleRecordRuleWin}
              onDeleteRule={handleDeleteRule}
              onSaveDecisionAsTask={(task) => handleAddTasks([task])}
            />
          )}

          {activeTab === 'reader' && (
            <EBookReaderView
              highlights={highlights}
              onCreateHighlight={handleCreateHighlight}
              onUpdateHighlight={handleUpdateHighlight}
              onDeleteHighlight={handleDeleteHighlight}
              onConvertHighlightToTask={handleConvertHighlightToTask}
            />
          )}

          {activeTab === 'science' && (
            <SciencePlaybookView
              onNavigate={setActiveTab}
              isSignedIn={isSignedIn}
              onSignIn={handleSignIn}
            />
          )}
        </main>
      </div>
    </div>
  );
}
