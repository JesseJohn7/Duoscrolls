const DB_NAME = "duoscrolls-video";
const STORE = "videos";

type Row = { key: string; name: string; type: string; blob: Blob };

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: "key" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("IndexedDB blocked"));
  });
}

export function videoKey(name: string, size: number): string {
  return `${name}:${size}`;
}

export async function saveVideo(key: string, file: File): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    store.clear(); // keep only the latest video
    const row: Row = { key, name: file.name, type: file.type, blob: file };
    store.put(row);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  db.close();
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* ignore */
  }
}

export async function loadVideo(key: string): Promise<File | null> {
  const db = await openDB();
  const row = await new Promise<Row | undefined>((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as Row | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return row ? new File([row.blob], row.name, { type: row.type }) : null;
}

export async function clearVideo(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
    db.close();
  } catch {
    /* ignore */
  }
}