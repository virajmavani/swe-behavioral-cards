"use client";

import { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Card, Competency, CardFormat, CompetencySet } from '@/types';
import { presets, getPreset } from '@/data/presets';

const competenciesFromPreset = (presetId: string): Competency[] =>
  (getPreset(presetId)?.competencies ?? []).map((c) => ({ ...c, cards: [] }));

const presetSet = (presetId: string): CompetencySet => ({
  id: presetId,
  name: getPreset(presetId)?.name ?? presetId,
  presetId,
  isPreset: true,
  competencies: competenciesFromPreset(presetId),
});

const buildDefaultState = (): AppState => ({
  sets: presets.map((p) => presetSet(p.id)),
  activeSetId: 'default',
  settings: {
    autoSave: true,
  },
});

const generateId = () =>
  Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

/**
 * Bring saved data up to the current shape:
 * - Old saves ({ competencies, settings }) become the Default set, cards kept.
 * - Built-in sets added since the data was saved are appended.
 */
export const migrateState = (saved: unknown): AppState => {
  const base = buildDefaultState();
  if (!saved || typeof saved !== 'object') return base;
  const data = saved as Partial<AppState> & { competencies?: Competency[] };

  let sets: CompetencySet[];
  if (Array.isArray(data.sets)) {
    sets = data.sets;
  } else if (Array.isArray(data.competencies)) {
    sets = [{ ...presetSet('default'), competencies: data.competencies }];
  } else {
    sets = [];
  }

  for (const preset of presets) {
    if (!sets.some((s) => s.isPreset && s.presetId === preset.id)) {
      sets.push(presetSet(preset.id));
    }
  }

  const activeSetId =
    data.activeSetId && sets.some((s) => s.id === data.activeSetId) ? data.activeSetId : 'default';

  return { sets, activeSetId, settings: { ...base.settings, ...data.settings } };
};

const LOCAL_STORAGE_KEY = 'behavioral-interview-prep';

interface AppContextType {
  state: AppState;
  activeSet: CompetencySet;
  addCard: (competencyId: string, title: string, format: CardFormat) => void;
  updateCard: (competencyId: string, card: Card) => void;
  deleteCard: (competencyId: string, cardId: string) => void;
  addCompetency: (name: string, description: string) => void;
  updateCompetency: (id: string, name: string, description: string) => void;
  deleteCompetency: (id: string) => void;
  unlinkCard: (homeCompetencyId: string, cardId: string, competencyId: string) => void;
  /** Move a story to another competency in the active set. Links are kept. */
  moveCard: (fromCompetencyId: string, cardId: string, toCompetencyId: string) => void;
  setActiveSet: (id: string) => void;
  createSet: (name: string, sourceSetId: string) => void;
  renameSet: (id: string, name: string) => void;
  deleteSet: (id: string) => void;
  updateSettings: (settings: AppState['settings']) => void;
  resetData: () => void;
  /** Replace all sets and stories with an imported backup (already sanitized). Keeps current settings. */
  importData: (data: unknown) => void;
  resetActiveSet: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<AppState>(buildDefaultState);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load data from localStorage - only run on client side
  useEffect(() => {
    try {
      const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedState) {
        setState(migrateState(JSON.parse(savedState)));
      }
    } catch (error) {
      console.error('Failed to load data from localStorage:', error);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // Save data to localStorage when state changes
  useEffect(() => {
    if (!isInitialized || !state.settings.autoSave) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error('Failed to save data to localStorage:', error);
    }
  }, [state, isInitialized]);

  const activeSet = state.sets.find((s) => s.id === state.activeSetId) ?? state.sets[0];

  /** Apply a change to the competencies of the active set only. */
  const updateActiveCompetencies = (fn: (competencies: Competency[]) => Competency[]) => {
    setState((prev) => ({
      ...prev,
      sets: prev.sets.map((set) =>
        set.id === prev.activeSetId ? { ...set, competencies: fn(set.competencies) } : set
      ),
    }));
  };

  const addCard = (competencyId: string, title: string, format: CardFormat) => {
    const newCard: Card = {
      id: generateId(),
      title,
      format,
      content: {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    updateActiveCompetencies((comps) =>
      comps.map((comp) =>
        comp.id === competencyId ? { ...comp, cards: [...comp.cards, newCard] } : comp
      )
    );
  };

  const updateCard = (competencyId: string, updatedCard: Card) => {
    updateActiveCompetencies((comps) =>
      comps.map((comp) =>
        comp.id === competencyId
          ? {
              ...comp,
              cards: comp.cards.map((card) =>
                card.id === updatedCard.id ? { ...updatedCard, updatedAt: Date.now() } : card
              ),
            }
          : comp
      )
    );
  };

  const deleteCard = (competencyId: string, cardId: string) => {
    updateActiveCompetencies((comps) =>
      comps.map((comp) =>
        comp.id === competencyId
          ? { ...comp, cards: comp.cards.filter((card) => card.id !== cardId) }
          : comp
      )
    );
  };

  const addCompetency = (name: string, description: string) => {
    const newCompetency: Competency = {
      id: name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now().toString().substring(8),
      name,
      description,
      cards: [],
    };
    updateActiveCompetencies((comps) => [...comps, newCompetency]);
  };

  const updateCompetency = (id: string, name: string, description: string) => {
    updateActiveCompetencies((comps) =>
      comps.map((comp) => (comp.id === id ? { ...comp, name, description } : comp))
    );
  };

  const deleteCompetency = (id: string) => {
    // Also drop links to the deleted competency from stories that live elsewhere.
    updateActiveCompetencies((comps) =>
      comps
        .filter((comp) => comp.id !== id)
        .map((comp) => ({
          ...comp,
          cards: comp.cards.map((card) =>
            card.linkedCompetencyIds?.includes(id)
              ? { ...card, linkedCompetencyIds: card.linkedCompetencyIds.filter((l) => l !== id) }
              : card
          ),
        }))
    );
  };

  /** Stop showing a story under a linked competency. The story stays in its home competency. */
  const unlinkCard = (homeCompetencyId: string, cardId: string, competencyId: string) => {
    updateActiveCompetencies((comps) =>
      comps.map((comp) =>
        comp.id === homeCompetencyId
          ? {
              ...comp,
              cards: comp.cards.map((card) =>
                card.id === cardId
                  ? { ...card, linkedCompetencyIds: (card.linkedCompetencyIds ?? []).filter((l) => l !== competencyId) }
                  : card
              ),
            }
          : comp
      )
    );
  };

  const moveCard = (fromCompetencyId: string, cardId: string, toCompetencyId: string) => {
    if (fromCompetencyId === toCompetencyId) return;
    updateActiveCompetencies((comps) => {
      const card = comps.find((c) => c.id === fromCompetencyId)?.cards.find((c) => c.id === cardId);
      if (!card || !comps.some((c) => c.id === toCompetencyId)) return comps;
      // A story can't be linked to its own home, so drop that link if it had one.
      const links = (card.linkedCompetencyIds ?? []).filter((l) => l !== toCompetencyId);
      const moved: Card = { ...card, linkedCompetencyIds: links.length ? links : undefined };
      return comps.map((comp) => {
        if (comp.id === fromCompetencyId) {
          return { ...comp, cards: comp.cards.filter((c) => c.id !== cardId) };
        }
        if (comp.id === toCompetencyId) {
          return { ...comp, cards: [...comp.cards.filter((c) => c.id !== cardId), moved] };
        }
        return comp;
      });
    });
  };

  const setActiveSet = (id: string) => {
    setState((prev) => ({ ...prev, activeSetId: id }));
  };

  /** Create a custom set that starts with a copy of another set's competencies (no cards). */
  const createSet = (name: string, sourceSetId: string) => {
    const id = 'custom-' + generateId();
    setState((prev) => {
      const source = prev.sets.find((s) => s.id === sourceSetId);
      const newSet: CompetencySet = {
        id,
        name,
        presetId: source?.presetId ?? 'default',
        isPreset: false,
        competencies: (source?.competencies ?? competenciesFromPreset('default')).map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          cards: [],
        })),
      };
      return { ...prev, sets: [...prev.sets, newSet], activeSetId: id };
    });
  };

  const renameSet = (id: string, name: string) => {
    setState((prev) => ({
      ...prev,
      sets: prev.sets.map((s) => (s.id === id && !s.isPreset ? { ...s, name } : s)),
    }));
  };

  const deleteSet = (id: string) => {
    setState((prev) => {
      const target = prev.sets.find((s) => s.id === id);
      if (!target || target.isPreset) return prev;
      return {
        ...prev,
        sets: prev.sets.filter((s) => s.id !== id),
        activeSetId: prev.activeSetId === id ? 'default' : prev.activeSetId,
      };
    });
  };

  const updateSettings = (settings: AppState['settings']) => {
    setState((prev) => ({ ...prev, settings }));
  };

  // Settings (e.g. auto-save) belong to this device, so keep them rather than
  // taking whatever the backup had.
  const importData = (data: unknown) => {
    setState((prev) => ({ ...migrateState(data), settings: prev.settings }));
  };

  const resetData = () => {
    setState(buildDefaultState());
  };

  /** Restore the active set's competencies to its preset template. Cards are removed. */
  const resetActiveSet = () => {
    setState((prev) => ({
      ...prev,
      sets: prev.sets.map((s) =>
        s.id === prev.activeSetId ? { ...s, competencies: competenciesFromPreset(s.presetId) } : s
      ),
    }));
  };

  return (
    <AppContext.Provider
      value={{
        state,
        activeSet,
        addCard,
        updateCard,
        deleteCard,
        addCompetency,
        updateCompetency,
        deleteCompetency,
        unlinkCard,
        moveCard,
        setActiveSet,
        createSet,
        renameSet,
        deleteSet,
        updateSettings,
        resetData,
        importData,
        resetActiveSet,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
