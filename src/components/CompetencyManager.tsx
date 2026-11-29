"use client";

import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useApp } from '@/context/AppContext';
import { getPreset } from '@/data/presets';
import { Competency } from '@/types';

interface CompetencyManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editCompetency?: Competency | null;
}

export default function CompetencyManager({ 
  open, 
  onOpenChange, 
  editCompetency = null 
}: CompetencyManagerProps) {
  const { activeSet, addCompetency, updateCompetency, deleteCompetency } = useApp();
  const presetName = getPreset(activeSet.presetId)?.name ?? 'Default';
  const isPresetCompetency = (competency: Competency) =>
    getPreset(activeSet.presetId)?.competencies.some((c) => c.id === competency.id) ?? false;
  const [name, setName] = useState(editCompetency?.name || '');
  const [description, setDescription] = useState(editCompetency?.description || '');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    
    if (!description.trim()) {
      setError('Description is required');
      return;
    }
    
    if (editCompetency) {
      updateCompetency(editCompetency.id, name.trim(), description.trim());
    } else {
      addCompetency(name.trim(), description.trim());
    }
    
    resetForm();
    onOpenChange(false);
  };

  const handleDelete = () => {
    if (editCompetency && confirm('Are you sure you want to delete this competency? All cards within it will be lost.')) {
      deleteCompetency(editCompetency.id);
      resetForm();
      onOpenChange(false);
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setError('');
  };

  // Reset form when dialog opens with a new competency
  useEffect(() => {
    if (open) {
      setName(editCompetency?.name || '');
      setDescription(editCompetency?.description || '');
      setError('');
    }
  }, [open, editCompetency?.id, editCompetency?.name, editCompetency?.description]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 dark:bg-black/70" />
        <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-full shadow-xl border border-gray-200 dark:border-slate-700">
          <Dialog.Title className="text-xl font-bold mb-4 text-blue-800 dark:text-blue-200 border-b pb-2">
            {editCompetency ? 'Edit Competency' : 'Add New Competency'}
            {editCompetency && isPresetCompetency(editCompetency) && (
              <span className="ml-2 text-xs font-normal text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-1 rounded-full">
                {presetName} Preset
              </span>
            )}
          </Dialog.Title>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 rounded-md">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            {editCompetency && isPresetCompetency(editCompetency) && (
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded-md mb-4 text-sm">
                <p className="font-medium">This competency comes from the {presetName} preset</p>
                <p>You can edit or delete it, and restore the preset from Settings.</p>
              </div>
            )}
            
            <div>
              <label htmlFor="competencyName" className="block text-sm font-semibold mb-2 text-gray-700 dark:text-slate-300">
                Competency Name
              </label>
              <input
                id="competencyName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border text-gray-800 dark:text-slate-200 border-gray-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                placeholder="e.g., Problem Solving, Leadership"
              />
            </div>
            
            <div>
              <label htmlFor="competencyDescription" className="block text-sm font-semibold mb-2 text-gray-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                id="competencyDescription"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border text-gray-800 dark:text-slate-200 border-gray-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                placeholder="Briefly describe this competency..."
              />
            </div>
          </div>
          
          <div className="flex justify-between mt-6">
            <div>
              {editCompetency && (
                <button
                  onClick={handleDelete}
                  className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 font-medium transition-colors"
                >
                  Delete
                </button>
              )}
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => {
                  resetForm();
                  onOpenChange(false);
                }}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 rounded-md font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium transition-colors shadow-sm"
              >
                {editCompetency ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Helper function to check if competency is one of the default ones
