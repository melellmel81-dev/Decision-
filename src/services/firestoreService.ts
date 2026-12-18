import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AutopilotCategory,
  AutopilotRule,
  BLUEPRINT_LIMITS,
  BookHighlight,
  DailyQuote,
  EnergyLevel,
  HighlightColor,
  ScienceMethod,
  TaskDomain,
  TaskItem,
  TaskKind,
  TaskStatus,
  UserProfile,
} from '../types';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

function clampInt(val: number, min: number, max: number): number {
  const rounded = Math.round(Number.isFinite(val) ? val : min);
  return Math.max(min, Math.min(max, rounded));
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid,
        displayName: String(data.displayName || displayName).slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
        energyLevel: (['fumes', 'steady', 'energized'].includes(data.energyLevel)
          ? data.energyLevel
          : 'steady') as EnergyLevel,
        dailyAnchorLimit: clampInt(data.dailyAnchorLimit ?? 3, 1, 5),
      };
    }

    const safeName = (displayName || 'Buoyant Member').trim().slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'Buoyant Member';
    await setDoc(ref, {
      uid,
      displayName: safeName,
      energyLevel: 'steady',
      dailyAnchorLimit: 3,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      displayName: safeName,
      energyLevel: 'steady',
      dailyAnchorLimit: 3,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserEnergy(uid: string, energyLevel: EnergyLevel): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      energyLevel,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeTasks(
  uid: string,
  onData: (tasks: TaskItem[]) => void,
): () => void {
  const path = 'tasks';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: TaskItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          title: data.title,
          domain: data.domain as TaskDomain,
          method: data.method as ScienceMethod,
          kind: data.kind as TaskKind,
          status: data.status as TaskStatus,
          isTopThree: Boolean(data.isTopThree),
          estimatedMinutes: Number(data.estimatedMinutes ?? 10),
          aiReasoning: data.aiReasoning,
          autopilotChoice: data.autopilotChoice,
          createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function createTask(
  uid: string,
  input: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>,
  customId?: string,
): Promise<string> {
  const id = sanitizeId(customId ?? `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `tasks/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title: input.title.trim().slice(0, BLUEPRINT_LIMITS.TASK_TITLE_MAX) || 'Untitled item',
      domain: input.domain,
      method: input.method,
      kind: input.kind,
      status: input.status,
      isTopThree: Boolean(input.isTopThree),
      estimatedMinutes: clampInt(input.estimatedMinutes, 1, 480),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.aiReasoning && input.aiReasoning.trim()) {
      payload.aiReasoning = input.aiReasoning.trim().slice(0, BLUEPRINT_LIMITS.AI_REASONING_MAX);
    }
    if (input.autopilotChoice && input.autopilotChoice.trim()) {
      payload.autopilotChoice = input.autopilotChoice.trim().slice(0, BLUEPRINT_LIMITS.AUTOPILOT_CHOICE_MAX);
    }
    await setDoc(doc(db, 'tasks', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createTasksBatch(
  uid: string,
  items: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>[],
): Promise<void> {
  if (items.length === 0) return;
  const path = 'tasks';
  try {
    const batch = writeBatch(db);
    items.slice(0, 10).forEach((input, idx) => {
      const id = sanitizeId(`task_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`);
      const payload: Record<string, unknown> = {
        ownerId: uid,
        title: input.title.trim().slice(0, BLUEPRINT_LIMITS.TASK_TITLE_MAX) || 'Untitled item',
        domain: input.domain,
        method: input.method,
        kind: input.kind,
        status: input.status,
        isTopThree: Boolean(input.isTopThree),
        estimatedMinutes: clampInt(input.estimatedMinutes, 1, 480),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.aiReasoning && input.aiReasoning.trim()) {
        payload.aiReasoning = input.aiReasoning.trim().slice(0, BLUEPRINT_LIMITS.AI_REASONING_MAX);
      }
      if (input.autopilotChoice && input.autopilotChoice.trim()) {
        payload.autopilotChoice = input.autopilotChoice.trim().slice(0, BLUEPRINT_LIMITS.AUTOPILOT_CHOICE_MAX);
      }
      batch.set(doc(db, 'tasks', id), payload);
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateTaskStatus(
  taskId: string,
  status: TaskStatus,
  isTopThree?: boolean,
): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    const updates: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (typeof isTopThree === 'boolean') {
      updates.isTopThree = isTopThree;
    }
    await updateDoc(doc(db, 'tasks', taskId), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTask(taskId: string): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeAutopilotRules(
  uid: string,
  onData: (rules: AutopilotRule[]) => void,
): () => void {
  const path = 'autopilotRules';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rules: AutopilotRule[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          triggerCondition: data.triggerCondition,
          defaultDecision: data.defaultDecision,
          category: data.category as AutopilotCategory,
          enabled: Boolean(data.enabled),
          timesSavedCount: Number(data.timesSavedCount ?? 0),
        };
      });
      onData(rules);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function createAutopilotRule(
  uid: string,
  input: Omit<AutopilotRule, 'id' | 'ownerId'>,
): Promise<string> {
  const id = sanitizeId(`rule_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `autopilotRules/${id}`;
  try {
    await setDoc(doc(db, 'autopilotRules', id), {
      ownerId: uid,
      triggerCondition: input.triggerCondition.trim().slice(0, BLUEPRINT_LIMITS.TRIGGER_MAX),
      defaultDecision: input.defaultDecision.trim().slice(0, BLUEPRINT_LIMITS.DEFAULT_DECISION_MAX),
      category: input.category,
      enabled: Boolean(input.enabled),
      timesSavedCount: clampInt(input.timesSavedCount, 0, 100000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAutopilotRule(
  ruleId: string,
  updates: { enabled: boolean; timesSavedCount: number },
): Promise<void> {
  const path = `autopilotRules/${ruleId}`;
  try {
    await updateDoc(doc(db, 'autopilotRules', ruleId), {
      enabled: updates.enabled,
      timesSavedCount: clampInt(updates.timesSavedCount, 0, 100000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAutopilotRule(ruleId: string): Promise<void> {
  const path = `autopilotRules/${ruleId}`;
  try {
    await deleteDoc(doc(db, 'autopilotRules', ruleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeHighlights(
  uid: string,
  onData: (highlights: BookHighlight[]) => void,
): () => void {
  const path = 'highlights';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(80),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: BookHighlight[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          bookId: data.bookId,
          chapterId: data.chapterId,
          paragraphIndex: Number(data.paragraphIndex ?? 0),
          selectedText: data.selectedText,
          color: data.color as HighlightColor,
          note: String(data.note ?? ''),
          convertedTaskId: data.convertedTaskId,
          createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function createHighlight(
  uid: string,
  input: Omit<BookHighlight, 'id' | 'ownerId' | 'createdAtMs'>,
): Promise<string> {
  const id = sanitizeId(`hl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `highlights/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      bookId: sanitizeId(input.bookId).slice(0, 80),
      chapterId: sanitizeId(input.chapterId).slice(0, 80),
      paragraphIndex: clampInt(input.paragraphIndex, 0, 500),
      selectedText: input.selectedText.trim().slice(0, BLUEPRINT_LIMITS.HIGHLIGHT_TEXT_MAX),
      color: input.color,
      note: input.note.trim().slice(0, BLUEPRINT_LIMITS.HIGHLIGHT_NOTE_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.convertedTaskId) {
      payload.convertedTaskId = sanitizeId(input.convertedTaskId);
    }
    await setDoc(doc(db, 'highlights', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateHighlightNote(
  highlightId: string,
  color: HighlightColor,
  note: string,
): Promise<void> {
  const path = `highlights/${highlightId}`;
  try {
    await updateDoc(doc(db, 'highlights', highlightId), {
      color,
      note: note.trim().slice(0, BLUEPRINT_LIMITS.HIGHLIGHT_NOTE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function markHighlightConverted(
  highlightId: string,
  taskId: string,
): Promise<void> {
  const path = `highlights/${highlightId}`;
  try {
    await updateDoc(doc(db, 'highlights', highlightId), {
      convertedTaskId: sanitizeId(taskId),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteHighlight(highlightId: string): Promise<void> {
  const path = `highlights/${highlightId}`;
  try {
    await deleteDoc(doc(db, 'highlights', highlightId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeSavedQuotes(
  uid: string,
  onData: (quotes: DailyQuote[]) => void,
): () => void {
  const path = 'savedQuotes';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: DailyQuote[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          quoteText: data.quoteText,
          author: data.author,
          theme: data.theme,
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function saveQuote(uid: string, quote: DailyQuote): Promise<string> {
  const id = sanitizeId(`qt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `savedQuotes/${id}`;
  try {
    await setDoc(doc(db, 'savedQuotes', id), {
      ownerId: uid,
      quoteText: quote.quoteText.trim().slice(0, BLUEPRINT_LIMITS.QUOTE_TEXT_MAX),
      author: quote.author.trim().slice(0, BLUEPRINT_LIMITS.QUOTE_AUTHOR_MAX),
      theme: quote.theme.trim().slice(0, BLUEPRINT_LIMITS.QUOTE_THEME_MAX),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteSavedQuote(quoteId: string): Promise<void> {
  const path = `savedQuotes/${quoteId}`;
  try {
    await deleteDoc(doc(db, 'savedQuotes', quoteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedStarterWorkspaceIfRequested(
  uid: string,
  starterTasks: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>[],
  starterRules: Omit<AutopilotRule, 'id' | 'ownerId'>[],
): Promise<void> {
  const batch = writeBatch(db);
  starterTasks.slice(0, 5).forEach((t, i) => {
    const id = sanitizeId(`seed_t_${Date.now()}_${i}`);
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title: t.title.slice(0, BLUEPRINT_LIMITS.TASK_TITLE_MAX),
      domain: t.domain,
      method: t.method,
      kind: t.kind,
      status: t.status,
      isTopThree: Boolean(t.isTopThree),
      estimatedMinutes: clampInt(t.estimatedMinutes, 1, 480),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (t.aiReasoning) payload.aiReasoning = t.aiReasoning.slice(0, BLUEPRINT_LIMITS.AI_REASONING_MAX);
    if (t.autopilotChoice) payload.autopilotChoice = t.autopilotChoice.slice(0, BLUEPRINT_LIMITS.AUTOPILOT_CHOICE_MAX);
    batch.set(doc(db, 'tasks', id), payload);
  });

  starterRules.slice(0, 4).forEach((r, i) => {
    const id = sanitizeId(`seed_r_${Date.now()}_${i}`);
    batch.set(doc(db, 'autopilotRules', id), {
      ownerId: uid,
      triggerCondition: r.triggerCondition.slice(0, BLUEPRINT_LIMITS.TRIGGER_MAX),
      defaultDecision: r.defaultDecision.slice(0, BLUEPRINT_LIMITS.DEFAULT_DECISION_MAX),
      category: r.category,
      enabled: Boolean(r.enabled),
      timesSavedCount: clampInt(r.timesSavedCount, 0, 100000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'tasks+autopilotRules');
  }
}
