export type GalleryTab = 'photos' | 'albums' | 'recommended' | 'trash';

export type ZoomLevel = 'day' | 'month' | 'year';

export type PaletteId = 'ocean' | 'sage' | 'terracotta' | 'violet';

export type WatermarkStyle = 'none' | 'leica-light' | 'leica-dark';

export interface ExifInfo {
  device: string;
  lens: string;
  focalLength: string;
  aperture: string;
  shutter: string;
  iso: number;
  width: number;
  height: number;
  sizeBytes: number;
  format: string;
}

export interface PhotoItem {
  id: string;
  title: string;
  caption: string;
  src: string;
  takenAt: string; // ISO string
  location: string;
  albumId: string; // 'camera' | 'screenshots' | 'downloads' | custom album id
  tags: string[];
  isFavorite: boolean;
  isHidden: boolean;
  trashedAt: string | null;
  exif: ExifInfo;
  isUserUpload?: boolean;
}

export interface CustomAlbum {
  id: string;
  name: string;
  createdAt: string;
}

export interface EditorSettings {
  rotate: number; // 0, 90, 180, 270
  straighten: number; // -30..30
  flipH: boolean;
  flipV: boolean;
  cropRatio: 'free' | '1:1' | '4:3' | '16:9' | '3:4';
  filterId: FilterPresetId;
  filterIntensity: number; // 0..100
  brightness: number; // -50..50
  contrast: number; // -50..50
  saturation: number; // -100..100
  warmth: number; // -50..50
  vignette: number; // 0..80
  watermark: WatermarkStyle;
}

export type FilterPresetId =
  | 'original'
  | 'leica-vibrant'
  | 'leica-authentic'
  | 'leica-bw-hc'
  | 'film-gold'
  | 'cyber-night'
  | 'soft-pastel'
  | 'warm-sunset';

export interface MemoryStory {
  id: string;
  title: string;
  subtitle: string;
  dateRange: string;
  photoIds: string[];
}

export type CollageLayoutId = 'two-col' | 'three-hero' | 'grid-2x2' | 'filmstrip';
