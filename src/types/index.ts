export type CardFormat = 'STAR' | 'CURL';

export interface Card {
  id: string;
  title: string;
  format: CardFormat;
  content: {
    situation?: string;
    task?: string;
    action?: string;
    result?: string;
    challenge?: string;
    understanding?: string;
    response?: string;
    lesson?: string;
  };
  /** Other competencies (in the same set) this story is also used for. Lives under its home competency. */
  linkedCompetencyIds?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Competency {
  id: string;
  name: string;
  description: string;
  cards: Card[];
}

export interface CompetencySet {
  id: string;
  name: string;
  /** Built-in sets have isPreset=true; custom sets were copied from presetId. */
  presetId: string;
  isPreset: boolean;
  competencies: Competency[];
}

export interface AppState {
  sets: CompetencySet[];
  activeSetId: string;
  settings: {
    autoSave: boolean;
  };
}