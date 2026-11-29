"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useApp } from '@/context/AppContext';
import { Card, Competency } from '@/types';
import { storiesFor } from '@/lib/stories';

export interface PracticeStart {
  /** Limit the deck to one competency; omit for every card in the set. */
  competencyId?: string;
  /** Card to start on. */
  cardId?: string;
  /** Start with the story side showing (used by "View"). */
  flipped?: boolean;
}

interface FlashcardPracticeProps {
  start: PracticeStart | null;
  onClose: () => void;
}

interface DeckItem {
  card: Card;
  competency: Competency;
}

const SECTIONS = {
  STAR: [
    { key: 'situation', label: 'Situation' },
    { key: 'task', label: 'Task' },
    { key: 'action', label: 'Action' },
    { key: 'result', label: 'Result' },
  ],
  CURL: [
    { key: 'challenge', label: 'Challenge' },
    { key: 'understanding', label: 'Understanding' },
    { key: 'response', label: 'Response' },
    { key: 'lesson', label: 'Lesson' },
  ],
} as const;

const formatStyles = {
  STAR: { badge: 'bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-200', letter: 'text-purple-700 dark:text-purple-300', rule: 'border-purple-300 dark:border-purple-700' },
  CURL: { badge: 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200', letter: 'text-green-700 dark:text-green-300', rule: 'border-green-300 dark:border-green-700' },
};

const shuffled = <T,>(items: T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export default function FlashcardPractice({ start, onClose }: FlashcardPracticeProps) {
  const { activeSet } = useApp();
  const open = start !== null;

  const [competencyFilter, setCompetencyFilter] = useState<string>('all');
  const [isShuffled, setIsShuffled] = useState(false);
  const [order, setOrder] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // "All": every story once, under its home competency.
  // One competency: its own stories plus ones linked to it, asked as that competency.
  const baseDeck: DeckItem[] = useMemo(() => {
    if (competencyFilter === 'all') {
      return activeSet.competencies.flatMap((competency) =>
        competency.cards.map((card) => ({ card, competency }))
      );
    }
    const competency = activeSet.competencies.find((c) => c.id === competencyFilter);
    return competency ? storiesFor(activeSet, competency).map(({ card }) => ({ card, competency })) : [];
  }, [activeSet, competencyFilter]);

  // The deck in display order. `order` holds card IDs so edits elsewhere don't reshuffle.
  const deck: DeckItem[] = useMemo(() => {
    const byId = new Map(baseDeck.map((item) => [item.card.id, item]));
    const ordered = order.map((id) => byId.get(id)).filter((x): x is DeckItem => !!x);
    return ordered.length === baseDeck.length ? ordered : baseDeck;
  }, [baseDeck, order]);

  // Reset whenever the practice session is (re)opened.
  useEffect(() => {
    if (!start) return;
    setCompetencyFilter(start.competencyId ?? 'all');
    setIsShuffled(false);
    setOrder([]);
    setFlipped(!!start.flipped);
  }, [start]);

  // Jump to the requested card once the deck for this session is built.
  useEffect(() => {
    if (!start) return;
    const i = start.cardId ? baseDeck.findIndex((item) => item.card.id === start.cardId) : 0;
    setIndex(Math.max(0, i));
    // Only when a session starts, not on every deck change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  const total = deck.length;
  const current = deck[Math.min(index, total - 1)];

  const go = useCallback(
    (delta: number) => {
      if (total === 0) return;
      setIndex((i) => (i + delta + total) % total);
      setFlipped(false);
    },
    [total]
  );

  const changeFilter = (value: string) => {
    setCompetencyFilter(value);
    setOrder([]);
    setIsShuffled(false);
    setIndex(0);
    setFlipped(false);
  };

  const toggleShuffle = () => {
    if (isShuffled) {
      setOrder([]);
    } else {
      setOrder(shuffled(baseDeck.map((item) => item.card.id)));
    }
    setIsShuffled(!isShuffled);
    setIndex(0);
    setFlipped(false);
  };

  // Keyboard: ←/→ to move, Space/Enter to flip.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('select, input, textarea')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      } else if ((e.key === ' ' || e.key === 'Enter') && !target.closest('button')) {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, go]);

  const competenciesWithCards = activeSet.competencies
    .map((c) => ({ competency: c, count: storiesFor(activeSet, c).length }))
    .filter((x) => x.count > 0);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed inset-0 flex flex-col p-4 sm:p-8 overflow-y-auto focus:outline-none"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="w-full max-w-3xl mx-auto flex flex-col flex-1 min-h-0">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <Dialog.Title className="text-xl font-bold text-white">Practice</Dialog.Title>
                <Dialog.Description className="text-sm text-slate-300">
                  {activeSet.name} set · Say the story out loud, then flip to check it.
                </Dialog.Description>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <label htmlFor="practiceFilter" className="sr-only">
                    Competency
                  </label>
                  <select
                    id="practiceFilter"
                    value={competencyFilter}
                    onChange={(e) => changeFilter(e.target.value)}
                    className="h-10 max-w-[12rem] sm:max-w-[16rem] appearance-none pl-3 pr-9 rounded-md bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-medium border border-gray-300 dark:border-slate-600 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="all">All competencies</option>
                    {competenciesWithCards.map(({ competency: c, count }) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({count})
                      </option>
                    ))}
                  </select>
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 dark:text-slate-400"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 7.5L10 12.5L15 7.5" />
                  </svg>
                </div>
                <button
                  onClick={toggleShuffle}
                  disabled={total < 2}
                  aria-pressed={isShuffled}
                  className={`h-10 px-3 rounded-md font-medium border transition-colors disabled:opacity-40 ${
                    isShuffled
                      ? 'bg-blue-500 text-white border-blue-400'
                      : 'bg-white/10 text-white border-white/30 hover:bg-white/20'
                  }`}
                >
                  Shuffle
                </button>
                <Dialog.Close
                  className="h-10 w-10 flex items-center justify-center rounded-md bg-white/10 text-white border border-white/30 hover:bg-white/20"
                  aria-label="Close practice"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </Dialog.Close>
              </div>
            </div>

            {total === 0 || !current ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-8 text-center max-w-md">
                  <p className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-2">No stories to practice yet</p>
                  <p className="text-gray-700 dark:text-slate-300">Add cards to your competencies, then come back here to practice them.</p>
                </div>
              </div>
            ) : (
              <>
                {/* Progress */}
                <div className="flex items-center gap-3 mb-3 text-sm text-slate-200">
                  <span className="font-medium tabular-nums">
                    {Math.min(index, total - 1) + 1} / {total}
                  </span>
                  <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-400 transition-all"
                      style={{ width: `${((Math.min(index, total - 1) + 1) / total) * 100}%` }}
                    />
                  </div>
                </div>

                {/* The flashcard: both faces share one grid cell so the card takes the taller face's height. */}
                <div className="flex-1 min-h-[22rem] [perspective:1600px]">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={flipped ? 'Show question' : 'Show story'}
                    onClick={(e) => {
                      if (window.getSelection()?.toString()) return; // don't flip while selecting text
                      if ((e.target as HTMLElement).closest('a, button, [data-no-flip]')) return;
                      setFlipped((f) => !f);
                    }}
                    className={`relative h-full grid cursor-pointer transition-transform duration-500 motion-reduce:transition-none [transform-style:preserve-3d] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400 rounded-2xl ${
                      flipped ? '[transform:rotateY(180deg)]' : ''
                    }`}
                  >
                    <CardFront item={current} hidden={flipped} />
                    <CardBack item={current} hidden={!flipped} />
                  </div>
                </div>

                {/* Navigation */}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <button
                    onClick={() => go(-1)}
                    aria-label="Previous card"
                    className="h-11 px-4 rounded-md bg-white/10 text-white border border-white/30 hover:bg-white/20 font-medium whitespace-nowrap"
                  >
                    ←<span className="hidden sm:inline"> Previous</span>
                  </button>
                  <button
                    onClick={() => setFlipped((f) => !f)}
                    className="h-11 px-6 rounded-md bg-blue-500 text-white hover:bg-blue-600 font-semibold shadow whitespace-nowrap"
                  >
                    {flipped ? 'Show question' : 'Show story'}
                  </button>
                  <button
                    onClick={() => go(1)}
                    aria-label="Next card"
                    className="h-11 px-4 rounded-md bg-white/10 text-white border border-white/30 hover:bg-white/20 font-medium whitespace-nowrap"
                  >
                    <span className="hidden sm:inline">Next </span>→
                  </button>
                </div>
                <p className="mt-3 text-center text-xs text-slate-300 hidden sm:block">
                  Space to flip · ← → to move · Esc to close
                </p>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const faceBase =
  'col-start-1 row-start-1 rounded-2xl bg-white dark:bg-slate-800 dark:ring-1 dark:ring-white/10 shadow-2xl [backface-visibility:hidden] flex flex-col min-h-0';

function CardFront({ item, hidden }: { item: DeckItem; hidden: boolean }) {
  const { card, competency } = item;
  return (
    <div className={`${faceBase} items-center justify-center text-center p-8 sm:p-12`} aria-hidden={hidden}>
      <span className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full">
        {competency.name}
      </span>
      <p className="mt-6 text-gray-700 dark:text-slate-300 text-lg">
        Tell me about a time you showed <span className="font-semibold text-gray-900 dark:text-slate-100">{competency.name}</span>.
      </p>
      <h2 className="mt-4 text-2xl sm:text-3xl font-bold text-gray-900 dark:text-slate-100 leading-snug">{card.title}</h2>
      <span className={`mt-6 text-xs font-semibold px-2.5 py-1 rounded-full ${formatStyles[card.format].badge}`}>
        {card.format}
      </span>
      <p className="mt-8 text-sm text-gray-600 dark:text-slate-400">Click the card or press Space to see your story</p>
    </div>
  );
}

function CardBack({ item, hidden }: { item: DeckItem; hidden: boolean }) {
  const { card, competency } = item;
  const styles = formatStyles[card.format];
  const sections = SECTIONS[card.format];
  const isEmpty = sections.every((s) => !card.content[s.key]?.trim());

  return (
    <div className={`${faceBase} [transform:rotateY(180deg)] overflow-hidden`} aria-hidden={hidden}>
      <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-200 dark:border-slate-700">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">{competency.name}</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${styles.badge}`}>{card.format}</span>
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100">{card.title}</h2>
      </div>
      <div data-no-flip className="flex-1 overflow-y-auto px-6 sm:px-8 py-5 space-y-5 cursor-auto">
        {isEmpty ? (
          <p className="text-gray-700 dark:text-slate-300 italic">
            This story has no details yet. Close practice and click the card to fill it in.
          </p>
        ) : (
          sections.map(({ key, label }) => {
            const text = card.content[key]?.trim();
            return (
              <section key={key} className={`border-l-4 pl-4 ${styles.rule}`}>
                <h3 className="text-sm font-bold uppercase tracking-wide text-gray-800 dark:text-slate-200 mb-1">
                  <span className={styles.letter}>{label[0]}</span>
                  {label.slice(1)}
                </h3>
                {text ? (
                  <p className="text-gray-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">{text}</p>
                ) : (
                  <p className="text-gray-600 dark:text-slate-400 italic">Not written yet</p>
                )}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
