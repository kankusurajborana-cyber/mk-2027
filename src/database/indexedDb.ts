import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { LifeOSData } from '../types/lifeos';

export interface MediaRecord {
  id: string;
  mimeType: string;
  fileName: string;
  blob: Blob;
  createdAt: string;
  syncedRemotePath?: string;
}

export interface SyncQueueItem {
  id: string;
  kind: 'vault_sync' | 'media_upload';
  payloadRef: string;
  attempts: number;
  nextRetryAt: number;
  lastError?: string;
  createdAt: string;
}

interface LifeOSDBSchema extends DBSchema {
  app_state: {
    key: string;
    value: LifeOSData;
  };
  media_blobs: {
    key: string;
    value: MediaRecord;
  };
  sync_queue: {
    key: string;
    value: SyncQueueItem;
  };
  snapshots: {
    key: string;
    value: {
      id: string;
      createdAt: string;
      data: LifeOSData;
    };
  };
}

const DB_NAME = 'mk2027_life_os_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<LifeOSDBSchema>> | null = null;

export function getLifeOSDB(): Promise<IDBPDatabase<LifeOSDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<LifeOSDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('app_state')) {
          db.createObjectStore('app_state');
        }
        if (!db.objectStoreNames.contains('media_blobs')) {
          db.createObjectStore('media_blobs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sync_queue')) {
          db.createObjectStore('sync_queue', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('snapshots')) {
          db.createObjectStore('snapshots', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

const STATE_KEY_PREFIX = 'vault_';

export async function loadLocalState(scopeKey = 'local'): Promise<LifeOSData | null> {
  const db = await getLifeOSDB();
  const data = await db.get('app_state', `${STATE_KEY_PREFIX}${scopeKey}`);
  return data ?? null;
}

export async function saveLocalState(data: LifeOSData, scopeKey = 'local'): Promise<void> {
  const db = await getLifeOSDB();
  await db.put('app_state', data, `${STATE_KEY_PREFIX}${scopeKey}`);
}

export async function saveSafetySnapshot(data: LifeOSData): Promise<void> {
  const db = await getLifeOSDB();
  const all = await db.getAll('snapshots');
  const id = `snap_${Date.now()}`;
  await db.put('snapshots', { id, createdAt: new Date().toISOString(), data });
  // Keep only latest 5 automatic recovery snapshots
  if (all.length >= 5) {
    const sorted = all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const toDelete = sorted.slice(0, all.length - 4);
    for (const item of toDelete) {
      await db.delete('snapshots', item.id);
    }
  }
}

export async function listSafetySnapshots() {
  const db = await getLifeOSDB();
  const all = await db.getAll('snapshots');
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function putMediaBlob(record: MediaRecord): Promise<void> {
  const db = await getLifeOSDB();
  await db.put('media_blobs', record);
}

export async function getMediaBlob(id: string): Promise<MediaRecord | undefined> {
  const db = await getLifeOSDB();
  return db.get('media_blobs', id);
}

export async function getAllMediaBlobs(): Promise<MediaRecord[]> {
  const db = await getLifeOSDB();
  return db.getAll('media_blobs');
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const db = await getLifeOSDB();
  await db.delete('media_blobs', id);
}

export async function enqueueSyncItem(item: SyncQueueItem): Promise<void> {
  const db = await getLifeOSDB();
  await db.put('sync_queue', item);
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getLifeOSDB();
  return db.getAll('sync_queue');
}

export async function removeSyncItem(id: string): Promise<void> {
  const db = await getLifeOSDB();
  await db.delete('sync_queue', id);
}
