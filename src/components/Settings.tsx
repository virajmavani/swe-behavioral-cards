"use client";

import { useState, useEffect, useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Switch from '@radix-ui/react-switch';
import { useApp } from '@/context/AppContext';
import { getPreset } from '@/data/presets';
import { ThemeSelect } from './ThemeToggle';
import { BackupError, downloadBackup, getLastBackupDate, parseBackupFile } from '@/lib/backup';
import { track } from '@/lib/analytics';

interface SettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function Settings({ open, onOpenChange }: SettingsProps) {
  const { state, activeSet, updateSettings, resetData, resetActiveSet, importData } = useApp();
  const presetName = getPreset(activeSet.presetId)?.name ?? 'Default';
  // Track client-side rendering to avoid hydration mismatch
  const [isClient, setIsClient] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [lastBackup, setLastBackup] = useState<Date | null>(null);
  const [backupMessage, setBackupMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Set client-side flag after component mounts
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Refresh the "last backup" date and clear old messages each time Settings opens.
  useEffect(() => {
    if (open) {
      setLastBackup(getLastBackupDate());
      setBackupMessage(null);
    }
  }, [open]);

  const storyCount = state.sets.reduce(
    (n, set) => n + set.competencies.reduce((m, c) => m + c.cards.length, 0),
    0
  );

  const handleDownloadBackup = () => {
    downloadBackup(state);
    track('backup_downloaded', { stories: storyCount });
    setLastBackup(getLastBackupDate());
    setBackupMessage({ kind: 'success', text: `Backup downloaded with ${storyCount} ${storyCount === 1 ? 'story' : 'stories'}.` });
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setBackupMessage(null);
    try {
      const backup = await parseBackupFile(file);
      const from = backup.exportedAt ? ` from ${backup.exportedAt.toLocaleString()}` : '';
      const skipped = backup.skipped
        ? `\n\n${backup.skipped} damaged ${backup.skipped === 1 ? 'entry' : 'entries'} in the file will be left out.`
        : '';
      const ok = confirm(
        `Restore this backup${from}?\n\nIt has ${backup.setCount} ${backup.setCount === 1 ? 'set' : 'sets'} and ${backup.storyCount} ${backup.storyCount === 1 ? 'story' : 'stories'}. ` +
          `It will replace all the sets and stories in this browser (${storyCount} ${storyCount === 1 ? 'story' : 'stories'} now). ` +
          `Download a backup first if you might need your current data.${skipped}`
      );
      if (!ok) return;
      importData(backup.data);
      track('backup_restored', {});
      setBackupMessage({
        kind: 'success',
        text: `Restored ${backup.storyCount} ${backup.storyCount === 1 ? 'story' : 'stories'} from the backup.`,
      });
    } catch (error) {
      setBackupMessage({
        kind: 'error',
        text: error instanceof BackupError ? error.message : "Couldn't read that file. Choose a backup downloaded from this app.",
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAutoSaveChange = (checked: boolean) => {
    updateSettings({ ...state.settings, autoSave: checked });
  };

  const handleResetData = () => {
    if (
      confirm(
        'Are you sure you want to reset all data? This action cannot be undone.'
      )
    ) {
      resetData();
      onOpenChange(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 dark:bg-black/70" />
        <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto">
          <Dialog.Title className="text-lg font-semibold mb-4 text-gray-900 dark:text-slate-100">
            Settings
          </Dialog.Title>
          
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-gray-800 dark:text-slate-200">Theme</h3>
                <p className="text-sm text-gray-700 dark:text-slate-300">System follows your device setting</p>
              </div>
              <ThemeSelect />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-800 dark:text-slate-200">Auto-save to Local Storage</h3>
                <p className="text-sm text-gray-700 dark:text-slate-300">
                  Save your changes automatically to browser storage
                </p>
              </div>
              {isClient && (
                <Switch.Root
                  checked={state.settings.autoSave}
                  onCheckedChange={handleAutoSaveChange}
                  className="w-[42px] h-[25px] bg-gray-300 dark:bg-slate-600 rounded-full relative data-[state=checked]:bg-blue-600"
                >
                  <Switch.Thumb className="block w-[21px] h-[21px] bg-white dark:bg-slate-900 rounded-full transition-transform duration-100 translate-x-0.5 will-change-transform data-[state=checked]:translate-x-[19px]" />
                </Switch.Root>
              )}
            </div>
            
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-slate-200 mb-1">Backup</h3>
              <p className="text-sm text-gray-700 dark:text-slate-300 mb-1">
                Your stories are only stored in this browser. Download a backup to keep them safe or move them to another device.
              </p>
              <p className="text-sm text-gray-600 dark:text-slate-400 mb-3">
                Last backup: {lastBackup ? lastBackup.toLocaleString() : 'never'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleDownloadBackup}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium"
                >
                  Download Backup
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-white text-blue-700 border border-blue-300 rounded-md hover:bg-blue-50 font-medium dark:bg-slate-900 dark:text-blue-300 dark:border-blue-800 dark:hover:bg-blue-950/40"
                >
                  Restore from File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  aria-label="Choose a backup file to restore"
                  onChange={(e) => handleRestoreFile(e.target.files?.[0])}
                />
              </div>
              {backupMessage && (
                <p
                  role={backupMessage.kind === 'error' ? 'alert' : 'status'}
                  className={`mt-3 text-sm rounded-md px-3 py-2 ${
                    backupMessage.kind === 'error'
                      ? 'bg-red-50 text-red-700 border border-red-300 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
                      : 'bg-green-50 text-green-800 border border-green-300 dark:bg-green-950/40 dark:text-green-200 dark:border-green-800'
                  }`}
                >
                  {backupMessage.text}
                </p>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-gray-800 dark:text-slate-200 mb-2">Data Management</h3>
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleResetData}
                  className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                >
                  Reset All Data
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Reset "${activeSet.name}" to the ${presetName} preset competencies? Custom competencies and all cards in this set will be deleted.`)) {
                      resetActiveSet();
                    }
                  }}
                  className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
                >
                  Reset &quot;{activeSet.name}&quot; to {presetName} Preset
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-800 dark:text-slate-200 mb-2">Competency Management</h3>
              <div className="text-sm text-gray-700 dark:text-slate-300 bg-gray-50 dark:bg-slate-800/60 p-3 rounded-md space-y-2">
                <p>Pick a company preset or one of your own sets from the dropdown. Each set keeps its own competencies and cards.</p>
                <p>Use &quot;New Set&quot; to make your own set, starting from any existing set. The reset button above restores the current set to the preset it came from.</p>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-slate-200 mb-2">About</h3>
              <div className="text-sm text-gray-700 dark:text-slate-300 bg-gray-50 dark:bg-slate-800/60 p-3 rounded-md">
                <p className="font-medium">Behavioral Interview Prep Tool</p>
                <p>Version 1.0.0</p>
              </div>
            </div>

            <div className="mt-4">
              <h3 className="font-semibold text-gray-800 dark:text-slate-200 mb-2">Format Guide</h3>
              <div className="text-sm text-gray-800 dark:text-slate-200">
                <div className="mb-3 bg-purple-50 dark:bg-purple-950/40 p-3 rounded-md border-l-4 border-purple-300 dark:border-purple-700">
                  <strong className="text-purple-800 dark:text-purple-200 font-semibold block mb-1">STAR Format:</strong>
                  <ul className="list-disc pl-5 text-gray-700 dark:text-slate-300 space-y-1">
                    <li><span className="font-medium text-purple-700 dark:text-purple-300">S</span>ituation: Set the scene and context</li>
                    <li><span className="font-medium text-purple-700 dark:text-purple-300">T</span>ask: Explain your responsibility</li>
                    <li><span className="font-medium text-purple-700 dark:text-purple-300">A</span>ction: Describe how you completed the task</li>
                    <li><span className="font-medium text-purple-700 dark:text-purple-300">R</span>esult: Share the outcomes of your actions</li>
                  </ul>
                </div>
                <div className="bg-green-50 dark:bg-green-950/40 p-3 rounded-md border-l-4 border-green-300 dark:border-green-700">
                  <strong className="text-green-800 dark:text-green-200 font-semibold block mb-1">CURL Format:</strong>
                  <ul className="list-disc pl-5 text-gray-700 dark:text-slate-300 space-y-1">
                    <li><span className="font-medium text-green-700 dark:text-green-300">C</span>hallenge: Describe the challenge or problem</li>
                    <li><span className="font-medium text-green-700 dark:text-green-300">U</span>nderstanding: How you analyzed it</li>
                    <li><span className="font-medium text-green-700 dark:text-green-300">R</span>esponse: What you did</li>
                    <li><span className="font-medium text-green-700 dark:text-green-300">L</span>esson: What you learned</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end mt-6">
            <button
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-slate-200 rounded-md hover:bg-gray-300 dark:hover:bg-slate-600"
            >
              Close
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}