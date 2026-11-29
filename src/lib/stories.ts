import { Card, Competency, CompetencySet } from '@/types';

/** A story shown under a competency, with the competency it actually lives in. */
export interface StoryRef {
  card: Card;
  home: Competency;
}

/** Stories from other competencies in the set that are linked to this one. */
export function linkedStories(set: CompetencySet, competencyId: string): StoryRef[] {
  return set.competencies.flatMap((home) =>
    home.id === competencyId
      ? []
      : home.cards
          .filter((card) => card.linkedCompetencyIds?.includes(competencyId))
          .map((card) => ({ card, home }))
  );
}

/** Own stories followed by linked ones. */
export function storiesFor(set: CompetencySet, competency: Competency): (StoryRef & { linked: boolean })[] {
  return [
    ...competency.cards.map((card) => ({ card, home: competency, linked: false })),
    ...linkedStories(set, competency.id).map((ref) => ({ ...ref, linked: true })),
  ];
}

/** Names of the existing competencies a story is linked to (ignores links to deleted ones). */
export function linkedNames(set: CompetencySet, card: Card): string[] {
  const ids = card.linkedCompetencyIds ?? [];
  return set.competencies.filter((c) => ids.includes(c.id)).map((c) => c.name);
}
