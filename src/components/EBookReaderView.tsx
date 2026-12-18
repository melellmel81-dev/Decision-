import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Highlighter,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { EBOOKS_LIBRARY } from '../data/books';
import {
  BookHighlight,
  HighlightColor,
  ScienceMethod,
  TaskDomain,
  TaskItem,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface EBookReaderViewProps {
  highlights: BookHighlight[];
  onCreateHighlight: (
    input: Omit<BookHighlight, 'id' | 'ownerId' | 'createdAtMs'>,
  ) => Promise<string>;
  onUpdateHighlight: (id: string, color: HighlightColor, note: string) => Promise<void>;
  onDeleteHighlight: (id: string) => Promise<void>;
  onConvertHighlightToTask: (
    highlightId: string,
    task: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>,
  ) => Promise<void>;
}

const COLOR_STYLES: Record<
  HighlightColor,
  { label: string; markClass: string; swatchClass: string }
> = {
  sunshine: {
    label: 'Sunshine',
    markClass: 'bg-amber-200/85 text-stone-900 rounded px-0.5',
    swatchClass: 'bg-amber-300 border-amber-500',
  },
  mint: {
    label: 'Mint',
    markClass: 'bg-teal-200/75 text-stone-900 rounded px-0.5',
    swatchClass: 'bg-teal-300 border-teal-600',
  },
  sky: {
    label: 'Sky',
    markClass: 'bg-sky-200/80 text-stone-900 rounded px-0.5',
    swatchClass: 'bg-sky-300 border-sky-600',
  },
};

function renderParagraphWithHighlights(
  text: string,
  paraHighlights: BookHighlight[],
): React.ReactNode {
  if (paraHighlights.length === 0) return text;

  const target = paraHighlights[0];
  const idx = text.indexOf(target.selectedText);
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + target.selectedText.length);
  const after = text.slice(idx + target.selectedText.length);

  return (
    <>
      {before}
      <mark className={COLOR_STYLES[target.color].markClass}>{match}</mark>
      {after}
    </>
  );
}

export function EBookReaderView({
  highlights,
  onCreateHighlight,
  onUpdateHighlight,
  onDeleteHighlight,
  onConvertHighlightToTask,
}: EBookReaderViewProps) {
  const [activeBookId, setActiveBookId] = useState(EBOOKS_LIBRARY[0].id);
  const activeBook = useMemo(
    () => EBOOKS_LIBRARY.find((b) => b.id === activeBookId) ?? EBOOKS_LIBRARY[0],
    [activeBookId],
  );

  const [activeChapterId, setActiveChapterId] = useState(activeBook.chapters[0].id);
  const activeChapter = useMemo(
    () =>
      activeBook.chapters.find((c) => c.id === activeChapterId) ??
      activeBook.chapters[0],
    [activeBook, activeChapterId],
  );

  const [surface, setSurface] = useState<'paper' | 'sun' | 'sepia'>('paper');
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');

  const [pendingSelection, setPendingSelection] = useState<{
    text: string;
    paragraphIndex: number;
  } | null>(null);
  const [draftColor, setDraftColor] = useState<HighlightColor>('sunshine');
  const [draftNote, setDraftNote] = useState('');
  const [savingHighlight, setSavingHighlight] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [convertError, setConvertError] = useState<string | null>(null);

  function handleSelectBook(bookId: string) {
    const nextBook = EBOOKS_LIBRARY.find((b) => b.id === bookId) ?? EBOOKS_LIBRARY[0];
    setActiveBookId(nextBook.id);
    setActiveChapterId(nextBook.chapters[0].id);
    setPendingSelection(null);
  }

  function handleTextMouseUp(paragraphIndex: number) {
    const selection = window.getSelection();
    const selected = selection?.toString().trim() ?? '';
    if (selected.length >= 6 && selected.length <= 1200) {
      setPendingSelection({ text: selected, paragraphIndex });
      setDraftNote('');
    }
  }

  function handleQuickParagraphSelect(paragraphIndex: number, text: string) {
    setPendingSelection({
      text: text.slice(0, 1200),
      paragraphIndex,
    });
    setDraftNote('');
  }

  async function handleSaveHighlight(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingSelection || savingHighlight) return;
    setSavingHighlight(true);
    try {
      await onCreateHighlight({
        bookId: activeBook.id,
        chapterId: activeChapter.id,
        paragraphIndex: pendingSelection.paragraphIndex,
        selectedText: pendingSelection.text.slice(0, 1200),
        color: draftColor,
        note: draftNote.trim().slice(0, 1000),
      });
      setPendingSelection(null);
      setDraftNote('');
      window.getSelection()?.removeAllRanges();
    } finally {
      setSavingHighlight(false);
    }
  }

  async function handleConvert(hl: BookHighlight) {
    if (convertingId) return;
    setConvertingId(hl.id);
    setConvertError(null);
    try {
      const res = await fetch('/api/ai/action-from-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedText: hl.selectedText,
          note: hl.note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to convert highlight.');

      const validDomains: TaskDomain[] = ['work', 'family', 'self'];
      const validMethods: ScienceMethod[] = ['do-first', 'two-minute', 'batch', 'autopilot', 'drop-guilt-free'];

      await onConvertHighlightToTask(hl.id, {
        title: String(data.title || hl.selectedText.slice(0, 100)).slice(0, 240),
        domain: validDomains.includes(data.domain) ? data.domain : 'self',
        method: validMethods.includes(data.method) ? data.method : 'two-minute',
        kind: 'task',
        status: 'active',
        isTopThree: false,
        estimatedMinutes: Math.max(2, Math.min(60, Number(data.estimatedMinutes) || 5)),
        aiReasoning: String(data.aiReasoning || 'Action turned directly from your e-book highlight.').slice(0, 500),
      });
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : 'Unable to convert note.');
    } finally {
      setConvertingId(null);
    }
  }

  const filteredHighlights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return highlights.filter((hl) => {
      if (!q) return true;
      return (
        hl.selectedText.toLowerCase().includes(q) ||
        hl.note.toLowerCase().includes(q)
      );
    });
  }, [highlights, searchQuery]);

  const surfaceClass =
    surface === 'paper'
      ? 'bg-white text-stone-900'
      : surface === 'sun'
        ? 'bg-amber-50/50 text-stone-900'
        : 'bg-[#F5EFE4] text-stone-900';

  const proseSizeClass =
    fontSize === 'sm'
      ? 'text-[15px] leading-[1.7]'
      : fontSize === 'md'
        ? 'text-base leading-[1.8]'
        : 'text-lg leading-[1.85]';

  return (
    <div className="space-y-8">
      {/* Curated E-Book Shelf */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {EBOOKS_LIBRARY.map((book) => {
          const isActive = book.id === activeBook.id;
          const bookHighlightCount = highlights.filter((h) => h.bookId === book.id).length;

          return (
            <button
              key={book.id}
              type="button"
              onClick={() => handleSelectBook(book.id)}
              className={`text-left rounded-2xl border p-5 transition-colors flex gap-5 items-stretch ${
                isActive
                  ? 'bg-white border-orange-500 ring-2 ring-orange-500/15'
                  : 'bg-white border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="w-24 sm:w-28 shrink-0 rounded-xl overflow-hidden border border-stone-200 aspect-[3/4]">
                <ResilientImage
                  src={book.coverUrl}
                  alt={`${book.title} book cover`}
                  className="w-full h-full object-cover"
                  fallbackTitle={book.title}
                />
              </div>
              <div className="flex flex-col justify-between min-w-0">
                <div>
                  <p className="text-xs text-stone-500 mb-1">
                    {book.author} · {book.chapters.length} Chapters ·{' '}
                    <span className="font-mono-tabular">{bookHighlightCount}</span> highlights
                  </p>
                  <h3 className="font-display text-lg font-bold text-stone-900 leading-snug">
                    {book.title}: {book.subtitle}
                  </h3>
                  <p className="mt-1.5 text-xs text-stone-600 line-clamp-2 leading-relaxed">
                    {book.description}
                  </p>
                </div>
                <p className="mt-3 text-xs font-semibold text-orange-600">
                  {isActive ? 'Currently Open' : 'Open E-Book →'}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Main Reader + Highlights & Notes Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* E-Book Reader Column */}
        <section
          className={`xl:col-span-7 border border-stone-200 rounded-2xl p-6 sm:p-8 transition-colors ${surfaceClass}`}
        >
          {/* Comfort & Chapter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-stone-200/80">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl">
              {activeBook.chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setActiveChapterId(ch.id);
                    setPendingSelection(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    ch.id === activeChapter.id
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {ch.numberLabel}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
                {(
                  [
                    { id: 'paper', label: 'Paper' },
                    { id: 'sun', label: 'Sunlit' },
                    { id: 'sepia', label: 'Sepia' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSurface(s.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      surface === s.id ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
                {(
                  [
                    { id: 'sm', label: 'A-' },
                    { id: 'md', label: 'A' },
                    { id: 'lg', label: 'A+' },
                  ] as const
                ).map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setFontSize(sz.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      fontSize === sz.id ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pending Selection Highlighter Bar */}
          {pendingSelection && (
            <form
              onSubmit={handleSaveHighlight}
              className="mt-5 rounded-xl border border-amber-300 bg-amber-50/90 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-amber-900 mb-1">
                    Ready to Highlight &amp; Annotate
                  </p>
                  <p className="text-xs text-stone-700 italic line-clamp-2">
                    &ldquo;{pendingSelection.text}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingSelection(null)}
                  className="text-xs text-stone-500 hover:text-stone-900 shrink-0"
                >
                  Cancel
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-stone-600 mr-1">Color:</span>
                {(Object.keys(COLOR_STYLES) as HighlightColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDraftColor(c)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      draftColor === c
                        ? 'bg-white border-stone-900 text-stone-900'
                        : 'bg-white/70 border-stone-200 text-stone-600'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-sm ${COLOR_STYLES[c].swatchClass}`} />
                    {COLOR_STYLES[c].label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  maxLength={1000}
                  placeholder="Add a quick note (optional): e.g. Try this on Tuesday evenings..."
                  className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
                <button
                  type="submit"
                  disabled={savingHighlight}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Highlighter className="w-3.5 h-3.5" />
                  {savingHighlight ? 'Saving...' : 'Save Highlight'}
                </button>
              </div>
            </form>
          )}

          {/* Chapter Header */}
          <div className="mt-6 mb-6">
            <p className="text-xs text-stone-500 mb-1.5">
              {activeBook.title} · {activeChapter.numberLabel} · {activeChapter.readMinutes} min read
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 leading-tight text-balance">
              {activeChapter.title}
            </h2>
            <p className="mt-4 text-sm text-teal-900 bg-teal-50/80 border border-teal-200/70 rounded-xl px-4 py-3 leading-relaxed">
              <span className="font-semibold">Core Science Takeaway: </span>
              {activeChapter.keyTakeaway}
            </p>
          </div>

          <p className="text-xs text-stone-500 mb-4">
            Tip: Drag across any sentence to highlight it, or click &ldquo;Highlight Paragraph&rdquo; beside any section.
          </p>

          {/* Reading Measure */}
          <div className="max-w-[65ch] space-y-6">
            {activeChapter.paragraphs.map((para, pIdx) => {
              const paraHighlights = highlights.filter(
                (h) =>
                  h.bookId === activeBook.id &&
                  h.chapterId === activeChapter.id &&
                  h.paragraphIndex === pIdx,
              );

              return (
                <div key={pIdx} className="group">
                  <p
                    onMouseUp={() => handleTextMouseUp(pIdx)}
                    onTouchEnd={() => handleTextMouseUp(pIdx)}
                    className={`${proseSizeClass} text-stone-800 select-text`}
                  >
                    {renderParagraphWithHighlights(para, paraHighlights)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleQuickParagraphSelect(pIdx, para)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 hover:text-orange-600 transition-colors"
                    >
                      <Highlighter className="w-3 h-3" />
                      Highlight &amp; Note Paragraph
                    </button>
                    {paraHighlights.length > 0 && (
                      <span className="text-xs text-teal-700 font-mono-tabular">
                        {paraHighlights.length} saved {paraHighlights.length === 1 ? 'note' : 'notes'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Notes & Highlights Studio */}
        <aside className="xl:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200">
            <div>
              <h3 className="font-display text-lg font-bold text-stone-900">
                Highlights &amp; Action Notes
              </h3>
              <p className="text-xs text-stone-500">
                Turn favorite insights straight into Calm Hub habits
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-stone-700">
              {highlights.length} total
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search highlights or notes..."
              className="w-full rounded-xl border border-stone-200 bg-[#FAFAF8] pl-9 pr-3.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            />
          </div>

          {convertError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {convertError}
            </p>
          )}

          {filteredHighlights.length === 0 ? (
            <div className="py-10 text-center">
              <BookOpen className="w-7 h-7 text-stone-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-stone-800">No highlights yet</p>
              <p className="text-xs text-stone-500 mt-1">
                Select any sentence on the left or click &ldquo;Highlight &amp; Note Paragraph&rdquo; to capture insights.
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[680px] overflow-y-auto pr-1">
              {filteredHighlights.map((hl) => {
                const bookMeta = EBOOKS_LIBRARY.find((b) => b.id === hl.bookId);
                const noteValue =
                  editingNotes[hl.id] !== undefined ? editingNotes[hl.id] : hl.note;
                const noteChanged =
                  editingNotes[hl.id] !== undefined && editingNotes[hl.id] !== hl.note;

                return (
                  <div
                    key={hl.id}
                    className="border border-stone-200 rounded-xl p-4 bg-[#FAFAF8] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-stone-500 truncate">
                        {bookMeta?.title ?? 'E-Book'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(Object.keys(COLOR_STYLES) as HighlightColor[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => onUpdateHighlight(hl.id, c, noteValue)}
                            aria-label={`Set highlight color ${c}`}
                            className={`w-4 h-4 rounded-sm border ${COLOR_STYLES[c].swatchClass} ${
                              hl.color === c ? 'ring-2 ring-stone-900 ring-offset-1' : 'opacity-65 hover:opacity-100'
                            }`}
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() => onDeleteHighlight(hl.id)}
                          aria-label="Delete highlight"
                          className="p-1 rounded text-stone-400 hover:text-red-600 transition-colors ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-stone-900 leading-relaxed">
                      <mark className={COLOR_STYLES[hl.color].markClass}>
                        &ldquo;{hl.selectedText}&rdquo;
                      </mark>
                    </p>

                    <div className="space-y-2">
                      <textarea
                        value={noteValue}
                        onChange={(e) =>
                          setEditingNotes((prev) => ({ ...prev, [hl.id]: e.target.value }))
                        }
                        rows={2}
                        maxLength={1000}
                        placeholder="Write your personal note or reflection..."
                        className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {noteChanged ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateHighlight(hl.id, hl.color, noteValue);
                              setEditingNotes((prev) => {
                                const copy = { ...prev };
                                delete copy[hl.id];
                                return copy;
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
                          >
                            <Check className="w-3 h-3" />
                            Save Note
                          </button>
                        ) : (
                          <span className="text-xs text-stone-400">
                            {hl.note ? 'Note saved' : 'Add a personal reflection'}
                          </span>
                        )}

                        {hl.convertedTaskId ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                            <Check className="w-3.5 h-3.5" />
                            Added to Calm Hub
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleConvert(hl)}
                            disabled={convertingId === hl.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                          >
                            <Sparkles className="w-3 h-3" />
                            {convertingId === hl.id ? 'Creating...' : 'Turn Into Action'}
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
