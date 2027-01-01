import * as XLSX from 'xlsx';
import type { LifeOSData, Transaction } from '../types/lifeos';
import { getAllMediaBlobs, putMediaBlob } from '../database/indexedDb';
import { blobToDataUrl, dataUrlToBlob } from './mediaService';

export interface FullBackupPayload {
  app: 'MK 2027 — MY LIFE OS';
  exportedAt: string;
  schemaVersion: number;
  data: LifeOSData;
  media: Array<{
    id: string;
    fileName: string;
    mimeType: string;
    createdAt: string;
    dataUrl: string;
  }>;
}

export async function exportFullBackupJSON(data: LifeOSData): Promise<void> {
  const blobs = await getAllMediaBlobs();
  const encodedMedia = await Promise.all(
    blobs.map(async (rec) => ({
      id: rec.id,
      fileName: rec.fileName,
      mimeType: rec.mimeType,
      createdAt: rec.createdAt,
      dataUrl: await blobToDataUrl(rec.blob),
    }))
  );

  const payload: FullBackupPayload = {
    app: 'MK 2027 — MY LIFE OS',
    exportedAt: new Date().toISOString(),
    schemaVersion: data.schemaVersion,
    data,
    media: encodedMedia,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  triggerDownload(blob, `mk-2027-backup-${new Date().toISOString().slice(0, 10)}.json`);
}

export async function importFullBackupJSON(file: File): Promise<LifeOSData> {
  const text = await file.text();
  const parsed = JSON.parse(text);

  let importedData: LifeOSData;
  if (parsed?.app === 'MK 2027 — MY LIFE OS' && parsed?.data) {
    importedData = parsed.data as LifeOSData;
    if (Array.isArray(parsed.media)) {
      for (const item of parsed.media) {
        if (item.id && item.dataUrl) {
          const blob = await dataUrlToBlob(item.dataUrl);
          await putMediaBlob({
            id: item.id,
            fileName: item.fileName || 'restored-file',
            mimeType: item.mimeType || blob.type,
            blob,
            createdAt: item.createdAt || new Date().toISOString(),
          });
        }
      }
    }
  } else if (parsed?.schemaVersion && parsed?.profile) {
    importedData = parsed as LifeOSData;
  } else {
    throw new Error('Invalid MK 2027 backup file format.');
  }

  return {
    ...importedData,
    lastModified: new Date().toISOString(),
  };
}

export function exportTransactionsCSV(transactions: Transaction[]): void {
  const headers = ['Date', 'Type', 'Title', 'Category', 'Payment Method', 'Amount (INR)', 'Notes'];
  const rows = transactions.map((t) => [
    t.date,
    t.type,
    `"${(t.title || '').replace(/"/g, '""')}"`,
    `"${(t.category || '').replace(/"/g, '""')}"`,
    `"${(t.paymentMethod || '').replace(/"/g, '""')}"`,
    String(t.amount),
    `"${(t.notes || '').replace(/"/g, '""')}"`,
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `mk-2027-finance-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportFinanceExcel(data: LifeOSData): void {
  const wb = XLSX.utils.book_new();

  const txRows = data.transactions.map((t) => ({
    Date: t.date,
    Type: t.type.toUpperCase(),
    Title: t.title,
    Category: t.category,
    'Payment Method': t.paymentMethod,
    'Amount (INR)': t.amount,
    Notes: t.notes || '',
  }));
  const wsTx = XLSX.utils.json_to_sheet(txRows);
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

  const nwRows = data.netWorthItems.map((n) => ({
    Item: n.name,
    Kind: n.kind.toUpperCase(),
    Category: n.category,
    'Amount (INR)': n.amount,
  }));
  const wsNw = XLSX.utils.json_to_sheet(nwRows);
  XLSX.utils.book_append_sheet(wb, wsNw, 'Net Worth');

  const goalRows = data.financialGoals.map((g) => ({
    Goal: g.title,
    Currency: g.currency,
    'Current Amount': g.currentAmount,
    'Target Amount': g.targetAmount,
    'Target Date': g.targetDate,
    'Progress %': g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0,
  }));
  const wsGoals = XLSX.utils.json_to_sheet(goalRows);
  XLSX.utils.book_append_sheet(wb, wsGoals, 'Financial Goals');

  XLSX.writeFile(wb, `mk-2027-finance-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
