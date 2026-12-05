import { CustomAlbum, PaletteId, PhotoItem, ZoomLevel } from '../types/gallery';

const DB_NAME = 'mi_gallery_m3_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';

export interface PersistedGalleryState {
  photos: PhotoItem[];
  customAlbums: CustomAlbum[];
  vaultPin: string;
}

export interface UiPreferences {
  darkMode: boolean;
  palette: PaletteId;
  zoomLevel: ZoomLevel;
}

const PREFS_KEY = 'mi_gallery_m3_prefs_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadGalleryState(): Promise<PersistedGalleryState | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get('gallery_state_v1');
      req.onsuccess = () => resolve((req.result as PersistedGalleryState) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveGalleryState(state: PersistedGalleryState): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(state, 'gallery_state_v1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota / private iframe restrictions
  }
}

export function loadUiPrefs(): UiPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { darkMode: false, palette: 'ocean', zoomLevel: 'day' };
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      darkMode: Boolean(parsed.darkMode),
      palette:
        parsed.palette === 'sage' ||
        parsed.palette === 'terracotta' ||
        parsed.palette === 'violet' ||
        parsed.palette === 'ocean'
          ? parsed.palette
          : 'ocean',
      zoomLevel:
        parsed.zoomLevel === 'month' || parsed.zoomLevel === 'year' || parsed.zoomLevel === 'day'
          ? parsed.zoomLevel
          : 'day',
    };
  } catch {
    return { darkMode: false, palette: 'ocean', zoomLevel: 'day' };
  }
}

export function saveUiPrefs(prefs: UiPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage restrictions
  }
}
