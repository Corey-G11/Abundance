import Dexie from 'dexie';

// Real on-device storage via IndexedDB (through Dexie). No Claude account,
// no network dependency, works fully offline once installed. One row per
// top-level state slice, mirroring the original artifact's window.storage
// keys 1:1 — this keeps every date/streak/aggregation function below an
// almost-verbatim port of already-proven logic instead of a rewrite.
export const db = new Dexie('abundanceDesk');

db.version(1).stores({
  // 'key' is the primary key; 'value' holds the JSON-serializable payload.
  kv: 'key'
});

export async function getStored(key, fallback) {
  try {
    const row = await db.kv.get(key);
    if (!row) return fallback;
    return row.value;
  } catch (e) {
    console.error('Read failed for', key, e);
    return fallback;
  }
}

export async function setStored(key, value) {
  try {
    await db.kv.put({ key, value });
    return true;
  } catch (e) {
    console.error('Save failed for', key, e);
    return false;
  }
}

export async function getAllStored() {
  try {
    const rows = await db.kv.toArray();
    const out = {};
    rows.forEach((r) => { out[r.key] = r.value; });
    return out;
  } catch (e) {
    console.error('Export read failed', e);
    return {};
  }
}
