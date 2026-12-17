"use client";

import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useApp } from '@/context/AppContext';
import { getPreset } from '@/data/presets';
import { track } from '@/lib/analytics';

type DialogMode = { kind: 'create' } | { kind: 'rename' } | null;

const selectClass =
  'w-full px-3 py-2 border text-gray-800 dark:text-slate-200 bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm';

// Native <select> with the browser arrow removed and our own chevron drawn on top,
// so it looks the same in every browser and matches the button height (h-10).
const dropdownClass =
  'h-10 w-full appearance-none pl-3 pr-10 border text-gray-900 dark:text-slate-100 font-medium bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-600 rounded-md cursor-pointer hover:border-gray-400 dark:hover:border-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm';

const buttonBase = 'h-10 px-4 rounded-md font-medium whitespace-nowrap';

function Chevron() {
  return (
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
  );
}

export default function SetSelector() {
  const { state, activeSet, setActiveSet, createSet, renameSet, deleteSet } = useApp();
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [name, setName] = useState('');
  const [sourceSetId, setSourceSetId] = useState('default');
  const [error, setError] = useState('');

  const presetSets = state.sets.filter((s) => s.isPreset);
  const customSets = state.sets.filter((s) => !s.isPreset);
  const preset = getPreset(activeSet.presetId);

  useEffect(() => {
    if (dialog?.kind === 'create') {
      setName('');
      setSourceSetId(activeSet.id);
    } else if (dialog?.kind === 'rename') {
      setName(activeSet.name);
    }
    setError('');
  }, [dialog, activeSet.id, activeSet.name]);

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Name is required');
      return;
    }
    if (state.sets.some((s) => s.id !== activeSet.id && s.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('A set with this name already exists');
      return;
    }
    if (dialog?.kind === 'create') {
      createSet(trimmed, sourceSetId);
      track('set_created', {
        from_preset: state.sets.find((s) => s.id === sourceSetId)?.presetId ?? 'default',
      });
    } else {
      renameSet(activeSet.id, trimmed);
    }
    setDialog(null);
  };

  const handleDelete = () => {
    if (confirm(`Delete the set "${activeSet.name}"? All its competencies and cards will be lost.`)) {
      deleteSet(activeSet.id);
    }
  };

  return (
    <div className="mb-6 p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="w-full sm:max-w-xs">
          <label htmlFor="competencySet" className="block text-sm font-semibold mb-1 text-gray-700 dark:text-slate-300">
            Competency set
          </label>
          <div className="relative">
            <select
              id="competencySet"
              value={activeSet.id}
              onChange={(e) => {
                const next = state.sets.find((s) => s.id === e.target.value);
                setActiveSet(e.target.value);
                // Custom set names are user text, so only send the preset it came from.
                if (next) track('set_switched', { preset: next.presetId, custom: !next.isPreset });
              }}
              className={dropdownClass}
            >
              <optgroup label="Company presets">
                {presetSets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
              {customSets.length > 0 && (
                <optgroup label="My sets">
                  {customSets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <Chevron />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setDialog({ kind: 'create' })}
            className={`${buttonBase} bg-blue-600 text-white hover:bg-blue-700`}
          >
            New Set
          </button>
          {!activeSet.isPreset && (
            <>
              <button
                onClick={() => setDialog({ kind: 'rename' })}
                className={`${buttonBase} bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-slate-200 hover:bg-gray-300 dark:hover:bg-slate-600`}
              >
                Rename
              </button>
              <button
                onClick={handleDelete}
                className={`${buttonBase} bg-red-600 text-white hover:bg-red-700`}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
      <p className="mt-2 text-sm text-gray-700 dark:text-slate-300">
        {activeSet.isPreset
          ? preset?.summary
          : `Custom set, started from ${preset?.name ?? 'Default'}. Add, edit or remove competencies as you like.`}
      </p>

      <Dialog.Root open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 dark:bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-[calc(100%-2rem)] shadow-xl border border-gray-200 dark:border-slate-700">
            <Dialog.Title className="text-xl font-bold mb-4 text-blue-800 dark:text-blue-200 border-b pb-2">
              {dialog?.kind === 'rename' ? 'Rename Set' : 'New Competency Set'}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {dialog?.kind === 'rename' ? 'Rename this competency set' : 'Create your own competency set'}
            </Dialog.Description>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 rounded-md">{error}</div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="setName" className="block text-sm font-semibold mb-2 text-gray-700 dark:text-slate-300">
                  Name
                </label>
                <input
                  id="setName"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                  className={selectClass}
                  placeholder="e.g., Stripe, My Target Companies"
                  autoFocus
                />
              </div>
              {dialog?.kind === 'create' && (
                <div>
                  <label htmlFor="sourceSet" className="block text-sm font-semibold mb-2 text-gray-700 dark:text-slate-300">
                    Start with competencies from
                  </label>
                  <div className="relative">
                    <select
                      id="sourceSet"
                      value={sourceSetId}
                      onChange={(e) => setSourceSetId(e.target.value)}
                      className={dropdownClass}
                    >
                      {state.sets.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <Chevron />
                  </div>
                  <p className="mt-1 text-xs text-gray-600 dark:text-slate-400">
                    The competencies are copied; your cards stay in their original set.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setDialog(null)}
                className="px-4 py-2 bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-slate-200 rounded-md hover:bg-gray-300 dark:hover:bg-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium"
              >
                {dialog?.kind === 'rename' ? 'Save' : 'Create Set'}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
