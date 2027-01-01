import {
  enqueueSyncItem,
  getSyncQueue,
  loadLocalState,
  removeSyncItem,
  saveLocalState,
  saveSafetySnapshot,
} from '../database/indexedDb';
import type { LifeOSData } from '../types/lifeos';
import { getSupabaseClient } from './supabaseClient';
import { syncPendingMedia } from './mediaService';

const DEVICE_ID_KEY = 'mk2027_device_id';

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = `dev_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export async function persistLocallyAndQueueSync(
  data: LifeOSData,
  scopeKey: string,
  userId?: string
): Promise<'saved' | 'offline' | 'synced' | 'error'> {
  const stamped: LifeOSData = {
    ...data,
    lastModified: new Date().toISOString(),
  };

  await saveLocalState(stamped, scopeKey);

  const supabase = getSupabaseClient();
  if (!supabase || !userId) {
    return 'saved';
  }

  if (!navigator.onLine) {
    await enqueueSyncItem({
      id: `vault_${userId}`,
      kind: 'vault_sync',
      payloadRef: scopeKey,
      attempts: 0,
      nextRetryAt: Date.now() + 5000,
      createdAt: new Date().toISOString(),
    });
    return 'offline';
  }

  try {
    await pushVaultToSupabase(stamped, userId);
    await removeSyncItem(`vault_${userId}`);
    return 'synced';
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed';
    await enqueueSyncItem({
      id: `vault_${userId}`,
      kind: 'vault_sync',
      payloadRef: scopeKey,
      attempts: 1,
      nextRetryAt: Date.now() + 10000,
      lastError: message,
      createdAt: new Date().toISOString(),
    });
    return 'error';
  }
}

export async function pushVaultToSupabase(data: LifeOSData, userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase not configured');

  const deviceId = getDeviceId();
  const { error } = await supabase.from('life_os_vault').upsert(
    {
      user_id: userId,
      payload: data,
      device_id: deviceId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) throw error;

  await supabase.from('life_os_profiles').upsert(
    {
      user_id: userId,
      display_name: data.profile.name,
      tagline: data.profile.tagline,
      theme: data.profile.theme,
      accent: data.profile.accent,
      currency: data.profile.currency,
      widget_order: data.profile.widgetOrder,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
}

export async function pullVaultFromSupabase(userId: string): Promise<LifeOSData | null> {
  const supabase = getSupabaseClient();
  if (!supabase || !navigator.onLine) return null;

  const { data, error } = await supabase
    .from('life_os_vault')
    .select('payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data?.payload) return null;
  return data.payload as LifeOSData;
}

export async function reconcileCloudAndLocal(
  scopeKey: string,
  userId?: string
): Promise<{ data: LifeOSData | null; source: 'cloud' | 'local' | 'none' }> {
  const local = await loadLocalState(scopeKey);
  if (!userId) {
    return local ? { data: local, source: 'local' } : { data: null, source: 'none' };
  }

  try {
    const cloud = await pullVaultFromSupabase(userId);
    if (!cloud && local) {
      await pushVaultToSupabase(local, userId);
      return { data: local, source: 'local' };
    }
    if (cloud && !local) {
      await saveLocalState(cloud, scopeKey);
      return { data: cloud, source: 'cloud' };
    }
    if (cloud && local) {
      const cloudTs = new Date(cloud.lastModified || 0).getTime();
      const localTs = new Date(local.lastModified || 0).getTime();
      if (cloudTs > localTs) {
        await saveSafetySnapshot(local);
        await saveLocalState(cloud, scopeKey);
        return { data: cloud, source: 'cloud' };
      } else {
        if (localTs > cloudTs) {
          await pushVaultToSupabase(local, userId);
        }
        return { data: local, source: 'local' };
      }
    }
  } catch {
    if (local) return { data: local, source: 'local' };
  }
  return { data: null, source: 'none' };
}

export async function retrySyncQueue(scopeKey: string, userId?: string): Promise<boolean> {
  if (!userId || !navigator.onLine) return false;
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const queue = await getSyncQueue();
  if (queue.length === 0) return true;

  let allSuccess = true;
  for (const item of queue) {
    if (item.nextRetryAt > Date.now()) continue;
    try {
      if (item.kind === 'vault_sync') {
        const local = await loadLocalState(scopeKey);
        if (local) {
          await pushVaultToSupabase(local, userId);
        }
        await removeSyncItem(item.id);
      } else if (item.kind === 'media_upload') {
        await syncPendingMedia(userId);
        await removeSyncItem(item.id);
      }
    } catch (err) {
      allSuccess = false;
      const attempts = item.attempts + 1;
      const backoffMs = Math.min(120000, 3000 * Math.pow(2, attempts));
      await enqueueSyncItem({
        ...item,
        attempts,
        nextRetryAt: Date.now() + backoffMs,
        lastError: err instanceof Error ? err.message : 'Retry failed',
      });
    }
  }
  return allSuccess;
}
