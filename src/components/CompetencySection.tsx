"use client";

import { useState } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import * as Dialog from '@radix-ui/react-dialog';
import { Card, Competency, CardFormat } from '@/types';
import { useApp } from '@/context/AppContext';
import CardEditor from './CardEditor';
import type { PracticeStart } from './FlashcardPractice';
import { linkedNames, storiesFor } from '@/lib/stories';
import { track } from '@/lib/analytics';

interface CompetencySectionProps {
  competency: Competency;
  onEdit?: () => void;
  onPractice?: (start: PracticeStart) => void;
}

export default function CompetencySection({ competency, onEdit, onPractice }: CompetencySectionProps) {
  const { activeSet, addCard, deleteCard, unlinkCard, moveCard } = useApp();
  // Own stories first, then stories linked here from other competencies.
  const stories = storiesFor(activeSet, competency);
  const [isNewCardDialogOpen, setIsNewCardDialogOpen] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardFormat, setNewCardFormat] = useState<CardFormat>('STAR');
  const [editingCard, setEditingCard] = useState<{ card: Card; homeId: string } | null>(null);
  const [movingCard, setMovingCard] = useState<Card | null>(null);
  const moveTargets = activeSet.competencies.filter((c) => c.id !== competency.id);

  const handleAddCard = () => {
    if (newCardTitle.trim()) {
      addCard(competency.id, newCardTitle.trim(), newCardFormat);
      track('story_created', { format: newCardFormat, preset: activeSet.presetId });
      setNewCardTitle('');
      setNewCardFormat('STAR');
      setIsNewCardDialogOpen(false);
    }
  };

  return (
    <Accordion.Item
      value={competency.id}
      className="border rounded-lg overflow-hidden mb-4"
    >
      <Accordion.Header className="w-full">
        <Accordion.Trigger className="flex justify-between items-center w-full p-4 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-left border-l-4 border-blue-500 shadow-sm">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200">{competency.name}</h3>
            <p className="text-sm text-gray-800 dark:text-slate-200 font-medium">{competency.description}</p>
          </div>
          <div className="flex items-center space-x-3">
            {onEdit && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 p-1 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded-full"
                aria-label="Edit competency"
                title="Edit competency"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </div>
            )}
            <span className="text-sm font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full">
              {stories.length} {stories.length === 1 ? 'card' : 'cards'}
            </span>
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="transform transition-transform data-[state=open]:rotate-180 text-blue-700 dark:text-blue-300"
            >
              <path
                d="M5 7.5L10 12.5L15 7.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Content className="p-4 bg-white dark:bg-slate-900 data-[state=open]:animate-slideDown data-[state=closed]:animate-slideUp overflow-hidden">
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={() => setIsNewCardDialogOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="mr-2"
            >
              <path
                d="M10 4V16M4 10H16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Add New Card
          </button>
          {onPractice && stories.length > 0 && (
            <button
              onClick={() => onPractice({ competencyId: competency.id })}
              className="px-4 py-2 bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 rounded-md hover:bg-indigo-50 dark:hover:bg-indigo-950/50 flex items-center font-medium"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2" aria-hidden="true">
                <rect x="2" y="6" width="15" height="13" rx="2" />
                <path d="M7 3h13a2 2 0 0 1 2 2v11" />
              </svg>
              Practice
            </button>
          )}
        </div>

        {stories.length === 0 ? (
          <p className="text-gray-700 dark:text-slate-300 text-center py-6 bg-gray-50 dark:bg-slate-800/60 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 font-medium">
            No cards yet. Add your first card to get started!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stories.map(({ card, home, linked }) => (
              <div
                key={`${home.id}:${card.id}`}
                className="border border-gray-200 dark:border-slate-700 rounded-lg p-4 hover:shadow-lg transition-all cursor-pointer bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700"
                onClick={() => setEditingCard({ card, homeId: home.id })}
              >
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-semibold text-gray-800 dark:text-slate-200">{card.title}</h4>
                  <div className="flex space-x-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      card.format === 'STAR' 
                        ? 'bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-200' 
                        : 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200'
                    }`}>
                      {card.format}
                    </span>
                    {onPractice && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPractice({ competencyId: competency.id, cardId: card.id, flipped: true });
                        }}
                        className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 p-1 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-full"
                        aria-label="View story"
                        title="View story"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </button>
                    )}
                    {!linked && moveTargets.length > 0 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMovingCard(card);
                        }}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 p-1 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-full"
                        aria-label="Move to another competency"
                        title="Move to another competency"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
                        </svg>
                      </button>
                    )}
                    {linked ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Remove this story from ${competency.name}? It stays in ${home.name}.`)) {
                            unlinkCard(home.id, card.id, competency.id);
                          }
                        }}
                        className="text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full"
                        aria-label={`Remove from ${competency.name}`}
                        title={`Remove from ${competency.name}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const alsoIn = linkedNames(activeSet, card);
                          const extra = alsoIn.length ? ` It will also be removed from ${alsoIn.join(', ')}.` : '';
                          if (confirm(`Are you sure you want to delete this card?${extra}`)) {
                            deleteCard(competency.id, card.id);
                          }
                        }}
                        className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 p-1 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-full"
                        aria-label="Delete card"
                        title="Delete card"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 20 20"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M3 6H17M7 6V4C7 3.46957 7.21071 2.96086 7.58579 2.58579C7.96086 2.21071 8.46957 2 9 2H11C11.5304 2 12.0391 2.21071 12.4142 2.58579C12.7893 2.96086 13 3.46957 13 4V6M8 10V16M12 10V16M4 6V17C4 17.5304 4.21071 18.0391 4.58579 18.4142C4.96086 18.7893 5.46957 19 6 19H14C14.5304 19 15.0391 18.7893 15.4142 18.4142C15.7893 18.0391 16 17.5304 16 17V6H4Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {linked ? (
                  <p className="-mt-1 mb-2 text-xs font-medium text-blue-700 dark:text-blue-300">
                    Linked from {home.name}
                  </p>
                ) : (
                  linkedNames(activeSet, card).length > 0 && (
                    <p className="-mt-1 mb-2 text-xs font-medium text-gray-600 dark:text-slate-400">
                      Also used for: {linkedNames(activeSet, card).join(', ')}
                    </p>
                  )
                )}
                
                <div className={`text-sm border-l-2 pl-3 py-1 mb-3 
                  ${card.format === 'STAR' ? 'border-purple-300 dark:border-purple-700' : 'border-green-300 dark:border-green-700'}`}>
                  {card.format === 'STAR' ? (
                    <div>
                      {card.content.situation && (
                        <p className="truncate">
                          <span className="font-medium text-purple-700 dark:text-purple-300">S:</span>{" "}
                          {card.content.situation.substring(0, 60)}
                          {card.content.situation.length > 60 ? "..." : ""}
                        </p>
                      )}
                      {!card.content.situation && 
                        !card.content.task && 
                        !card.content.action && 
                        !card.content.result && (
                          <p className="italic text-gray-700 dark:text-slate-300 font-medium">Click to add details</p>
                        )}
                    </div>
                  ) : (
                    <div>
                      {card.content.challenge && (
                        <p className="truncate">
                          <span className="font-medium text-green-700 dark:text-green-300">C:</span>{" "}
                          {card.content.challenge.substring(0, 60)}
                          {card.content.challenge.length > 60 ? "..." : ""}
                        </p>
                      )}
                      {!card.content.challenge && 
                        !card.content.understanding && 
                        !card.content.response && 
                        !card.content.lesson && (
                          <p className="italic text-gray-700 dark:text-slate-300 font-medium">Click to add details</p>
                        )}
                    </div>
                  )}
                </div>
                
                <div className="text-xs text-gray-600 dark:text-slate-400 mt-2 flex items-center">
                  <svg className="w-3 h-3 mr-1 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                  <span className="font-medium">Last updated:</span> <span className="ml-1">{new Date(card.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add New Card Dialog */}
        <Dialog.Root
          open={isNewCardDialogOpen}
          onOpenChange={setIsNewCardDialogOpen}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/50 dark:bg-black/70" />
            <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-full max-h-[85vh] overflow-auto shadow-xl border border-gray-200 dark:border-slate-700">
              <Dialog.Title className="text-xl font-bold mb-4 text-blue-800 dark:text-blue-200 border-b pb-2">
                Add New Card
              </Dialog.Title>
              <div className="space-y-4">
                <div>
                  <label htmlFor="cardTitle" className="block text-sm font-semibold mb-1 text-gray-700 dark:text-slate-300">
                    Card Title
                  </label>
                  <input
                    id="cardTitle"
                    value={newCardTitle}
                    onChange={(e) => setNewCardTitle(e.target.value)}
                    className="w-full px-3 py-2 border text-gray-800 dark:text-slate-200 border-gray-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                    placeholder="e.g., Leading a cross-functional team"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-slate-300">Format</label>
                  <div className="flex gap-6 bg-gray-50 dark:bg-slate-800/60 p-3 rounded-md">
                    <label className="inline-flex items-center cursor-pointer">
                      <input
                        type="radio"
                        checked={newCardFormat === 'STAR'}
                        onChange={() => setNewCardFormat('STAR')}
                        className="mr-2 h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500"
                      />
                      <span className="text-gray-800 dark:text-slate-200 font-medium">STAR</span>
                      <span className="text-xs text-gray-500 dark:text-slate-400 ml-1">(Situation, Task, Action, Result)</span>
                    </label>
                    <label className="inline-flex items-center cursor-pointer">
                      <input
                        type="radio"
                        checked={newCardFormat === 'CURL'}
                        onChange={() => setNewCardFormat('CURL')}
                        className="mr-2 h-4 w-4 text-green-600 dark:text-green-400 focus:ring-green-500"
                      />
                      <span className="text-gray-800 dark:text-slate-200 font-medium">CURL</span>
                      <span className="text-xs text-gray-500 dark:text-slate-400 ml-1">(Challenge, Understanding, Response, Lesson)</span>
                    </label>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={() => setIsNewCardDialogOpen(false)}
                  className="px-4 py-2 rounded-md bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-800 dark:text-slate-200 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddCard}
                  className="px-4 py-2 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors shadow-sm"
                  disabled={!newCardTitle.trim()}
                >
                  Add Card
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Move Card Dialog */}
        <Dialog.Root open={!!movingCard} onOpenChange={(open) => !open && setMovingCard(null)}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/50 dark:bg-black/70" />
            <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-[calc(100%-2rem)] max-h-[85vh] overflow-auto shadow-xl border border-gray-200 dark:border-slate-700">
              <Dialog.Title className="text-xl font-bold mb-1 text-blue-800 dark:text-blue-200">
                Move story
              </Dialog.Title>
              <Dialog.Description className="text-sm text-gray-700 dark:text-slate-300 mb-4">
                Move &ldquo;{movingCard?.title}&rdquo; from {competency.name} to:
              </Dialog.Description>
              <ul className="space-y-2">
                {moveTargets.map((target) => (
                  <li key={target.id}>
                    <button
                      onClick={() => {
                        if (movingCard) moveCard(competency.id, movingCard.id, target.id);
                        setMovingCard(null);
                      }}
                      className="w-full text-left px-4 py-2.5 rounded-md border border-gray-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-gray-800 dark:text-slate-200 font-medium transition-colors"
                    >
                      {target.name}
                      {movingCard?.linkedCompetencyIds?.includes(target.id) && (
                        <span className="ml-2 text-xs font-normal text-gray-600 dark:text-slate-400">(already linked)</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex justify-end mt-5">
                <Dialog.Close className="px-4 py-2 rounded-md bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-800 dark:text-slate-200 font-medium transition-colors">
                  Cancel
                </Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Edit Card Dialog */}
        <Dialog.Root open={!!editingCard} onOpenChange={(open) => !open && setEditingCard(null)}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/50 dark:bg-black/70" />
            <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 rounded-lg max-w-3xl w-[calc(100%-2rem)] max-h-[85vh] overflow-auto">
              {editingCard && (
                <CardEditor
                  competencyId={editingCard.homeId}
                  card={editingCard.card}
                  onClose={() => setEditingCard(null)}
                />
              )}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </Accordion.Content>
    </Accordion.Item>
  );
}