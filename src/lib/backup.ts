import { AppState, Card, CardFormat, Competency, CompetencySet } from '@/types';

/** Identifies our backup files and lets future versions change the format. */
const BACKUP_APP_ID = 'behavioral-interview-prep';
const BACKUP_VERSION = 1;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const LAST_BACKUP_KEY = 'behavioral-interview-prep:last-backup';

interface BackupFile {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  data: AppState;
}

export interface ParsedBackup {
  /** Sanitized data. Still needs migrateState() to add missing presets etc. */
  data: unknown;
  exportedAt?: Date;
  setCount: number;
  storyCount: number;
  /** Malformed sets, competencies or cards that were left out. */
  skipped: number;
}

// ---------- Export ----------

export function downloadBackup(state: AppState): void {
  const backup: BackupFile = {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `behavioral-prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  try {
    localStorage.setItem(LAST_BACKUP_KEY, backup.exportedAt);
  } catch {
    // Not critical: only used for the "last backup" reminder.
  }
}

export function getLastBackupDate(): Date | null {
  try {
    const value = localStorage.getItem(LAST_BACKUP_KEY);
    return value ? new Date(value) : null;
  } catch {
    return null;
  }
}

// ---------- Import ----------

export class BackupError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

const CONTENT_KEYS = [
  'situation', 'task', 'action', 'result',
  'challenge', 'understanding', 'response', 'lesson',
] as const;

/** Keep the first item with each ID; count the rest as skipped. */
function uniqueById<T extends { id: string }>(items: T[], counter: { skipped: number }): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      counter.skipped++;
      return false;
    }
    seen.add(item.id);
    return true;
  });
}

/**
 * Rebuild each record field by field so only known fields with the right types
 * get into the app, whatever the file contains.
 */
function cleanCard(raw: unknown, counter: { skipped: number }): Card | null {
  if (!isObject(raw) || !str(raw.id) || typeof raw.title !== 'string') {
    counter.skipped++;
    return null;
  }
  const format: CardFormat = raw.format === 'CURL' ? 'CURL' : 'STAR';
  const content: Card['content'] = {};
  const rawContent = isObject(raw.content) ? raw.content : {};
  for (const key of CONTENT_KEYS) {
    const value = str(rawContent[key]);
    if (value !== undefined) content[key] = value;
  }
  const links = Array.isArray(raw.linkedCompetencyIds)
    ? [...new Set(raw.linkedCompetencyIds.filter((l): l is string => typeof l === 'string'))]
    : [];
  const now = Date.now();
  return {
    id: raw.id as string,
    title: raw.title,
    format,
    content,
    ...(links.length ? { linkedCompetencyIds: links } : {}),
    createdAt: num(raw.createdAt, now),
    updatedAt: num(raw.updatedAt, now),
  };
}

function cleanCompetency(raw: unknown, counter: { skipped: number }): Competency | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.name)) {
    counter.skipped++;
    return null;
  }
  const cards = Array.isArray(raw.cards) ? raw.cards : [];
  return {
    id: raw.id as string,
    name: raw.name as string,
    description: str(raw.description) ?? '',
    cards: uniqueById(
      cards.map((c) => cleanCard(c, counter)).filter((c): c is Card => c !== null),
      counter
    ),
  };
}

function cleanSet(raw: unknown, counter: { skipped: number }): CompetencySet | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.name) || !Array.isArray(raw.competencies)) {
    counter.skipped++;
    return null;
  }
  return {
    id: raw.id as string,
    name: raw.name as string,
    presetId: str(raw.presetId) ?? 'default',
    isPreset: raw.isPreset === true,
    competencies: uniqueById(
      raw.competencies.map((c) => cleanCompetency(c, counter)).filter((c): c is Competency => c !== null),
      counter
    ),
  };
}

/** Read and check a backup file. Throws BackupError with a user-facing message. */
export async function parseBackupFile(file: File): Promise<ParsedBackup> {
  if (file.size > MAX_FILE_BYTES) {
    throw new BackupError('That file is too large to be a backup from this app (over 5 MB).');
  }

  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new BackupError("That file isn't valid JSON. Choose a backup downloaded from this app.");
  }

  // Accept our backup wrapper, or a raw copy of the saved app data.
  let payload: unknown = json;
  let exportedAt: Date | undefined;
  if (isObject(json) && json.app === BACKUP_APP_ID) {
    if (typeof json.version !== 'number' || json.version > BACKUP_VERSION) {
      throw new BackupError('This backup was made by a newer version of the app and can\'t be restored here.');
    }
    payload = json.data;
    const date = str(json.exportedAt) ? new Date(json.exportedAt as string) : undefined;
    exportedAt = date && !Number.isNaN(date.getTime()) ? date : undefined;
  }

  if (!isObject(payload)) {
    throw new BackupError("That file doesn't look like a backup from this app.");
  }

  const counter = { skipped: 0 };
  let data: { sets?: CompetencySet[]; activeSetId?: string; competencies?: Competency[] };

  if (Array.isArray(payload.sets)) {
    const uniqueSets = uniqueById(
      payload.sets.map((s) => cleanSet(s, counter)).filter((s): s is CompetencySet => s !== null),
      counter
    );
    if (uniqueSets.length === 0) {
      throw new BackupError("That backup doesn't contain any competency sets.");
    }
    data = { sets: uniqueSets, activeSetId: str(payload.activeSetId) };
  } else if (Array.isArray(payload.competencies)) {
    // Data saved before competency sets existed.
    data = {
      competencies: uniqueById(
        payload.competencies.map((c) => cleanCompetency(c, counter)).filter((c): c is Competency => c !== null),
        counter
      ),
    };
  } else {
    throw new BackupError("That file doesn't look like a backup from this app.");
  }

  const sets = data.sets ?? [{ competencies: data.competencies ?? [] }];
  return {
    data,
    exportedAt,
    setCount: sets.length,
    storyCount: sets.reduce(
      (n, s) => n + s.competencies.reduce((m, c) => m + c.cards.length, 0),
      0
    ),
    skipped: counter.skipped,
  };
}
