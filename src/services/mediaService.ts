import {
  deleteMediaBlob,
  enqueueSyncItem,
  getAllMediaBlobs,
  getMediaBlob,
  type MediaRecord,
  putMediaBlob,
} from '../database/indexedDb';
import { getSupabaseClient } from './supabaseClient';
import { uid } from '../utils/formatters';

const objectUrlCache = new Map<string, string>();

export async function saveMediaFile(
  blob: Blob,
  fileName: string,
  mimeType?: string,
  userId?: string
): Promise<string> {
  const id = uid('med');
  const record: MediaRecord = {
    id,
    fileName,
    mimeType: mimeType || blob.type || 'application/octet-stream',
    blob,
    createdAt: new Date().toISOString(),
  };

  await putMediaBlob(record);

  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase && navigator.onLine) {
      try {
        const remotePath = `${userId}/${id}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error } = await supabase.storage
          .from('life-os-media')
          .upload(remotePath, blob, { contentType: record.mimeType, upsert: true });
        if (!error) {
          record.syncedRemotePath = remotePath;
          await putMediaBlob(record);
        } else {
          await queueMediaUpload(id);
        }
      } catch {
        await queueMediaUpload(id);
      }
    } else if (supabase) {
      await queueMediaUpload(id);
    }
  }

  return id;
}

async function queueMediaUpload(mediaId: string) {
  await enqueueSyncItem({
    id: `media_${mediaId}`,
    kind: 'media_upload',
    payloadRef: mediaId,
    attempts: 0,
    nextRetryAt: Date.now(),
    createdAt: new Date().toISOString(),
  });
}

export async function resolveMediaUrl(mediaId: string): Promise<string | null> {
  if (objectUrlCache.has(mediaId)) {
    return objectUrlCache.get(mediaId)!;
  }
  const rec = await getMediaBlob(mediaId);
  if (rec?.blob) {
    const url = URL.createObjectURL(rec.blob);
    objectUrlCache.set(mediaId, url);
    return url;
  }
  return null;
}

export async function removeMedia(mediaId: string, userId?: string): Promise<void> {
  const rec = await getMediaBlob(mediaId);
  if (objectUrlCache.has(mediaId)) {
    URL.revokeObjectURL(objectUrlCache.get(mediaId)!);
    objectUrlCache.delete(mediaId);
  }
  if (rec?.syncedRemotePath && userId) {
    const supabase = getSupabaseClient();
    if (supabase && navigator.onLine) {
      await supabase.storage.from('life-os-media').remove([rec.syncedRemotePath]);
    }
  }
  await deleteMediaBlob(mediaId);
}

export async function syncPendingMedia(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase || !navigator.onLine) return;
  const blobs = await getAllMediaBlobs();
  for (const rec of blobs) {
    if (!rec.syncedRemotePath) {
      const remotePath = `${userId}/${rec.id}_${rec.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage
        .from('life-os-media')
        .upload(remotePath, rec.blob, { contentType: rec.mimeType, upsert: true });
      if (!error) {
        rec.syncedRemotePath = remotePath;
        await putMediaBlob(rec);
      }
    }
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
