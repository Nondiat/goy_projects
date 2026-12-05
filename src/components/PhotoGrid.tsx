import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  EyeOff,
  FolderInput,
  Heart,
  LayoutGrid,
  Moon,
  Palette,
  Search,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PaletteId, PhotoItem, ZoomLevel } from '../types/gallery';
import { SafeImage } from './SafeImage';
import { formatBytes } from '../lib/canvasEngine';

interface PhotoGridProps {
  photos: PhotoItem[];
  zoomLevel: ZoomLevel;
  onZoomChange: (zoom: ZoomLevel) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  palette: PaletteId;
  onPaletteChange: (p: PaletteId) => void;
  selectionMode: boolean;
  selectedIds: Set<string>;
  onToggleSelectionMode: () => void;
  onToggleSelectId: (id: string) => void;
  onSelectMany: (ids: string[]) => void;
  onClearSelection: () => void;
  onOpenPhoto: (photo: PhotoItem) => void;
  onBatchFavorite: (ids: string[]) => void;
  onBatchMoveToAlbum: (ids: string[]) => void;
  onBatchHide: (ids: string[]) => void;
  onBatchDelete: (ids: string[]) => void;
  onBatchCollage: (ids: string[]) => void;
  onDropFiles: (files: FileList) => void;
}

const PALETTE_SWATCHES: { id: PaletteId; label: string; color: string }[] = [
  { id: 'ocean', label: 'Океан', color: '#1a5fc2' },
  { id: 'sage', label: 'Шалфей', color: '#2d6a45' },
  { id: 'terracotta', label: 'Терракота', color: '#9a4424' },
  { id: 'violet', label: 'Лаванда', color: '#5d4ea8' },
];

const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

const MONTHS_NOM = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

function getGroupKeyAndTitle(iso: string, zoom: ZoomLevel): { key: string; title: string } {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = d.getMonth();
  const day = d.getDate();

  if (zoom === 'year') {
    return { key: `${y}`, title: `${y} год` };
  }
  if (zoom === 'month') {
    return { key: `${y}-${String(m + 1).padStart(2, '0')}`, title: `${MONTHS_NOM[m]} ${y}` };
  }

  // Day grouping with Xiaomi-style relative headings (Today / Yesterday)
  const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (key === '2026-12-05') return { key, title: 'Сегодня' };
  if (key === '2026-12-04') return { key, title: 'Вчера' };
  return { key, title: `${day} ${MONTHS_GEN[m]} ${y}` };
}

export const PhotoGrid: React.FC<PhotoGridProps> = ({
  photos,
  zoomLevel,
  onZoomChange,
  searchQuery,
  onSearchChange,
  darkMode,
  onToggleDarkMode,
  palette,
  onPaletteChange,
  selectionMode,
  selectedIds,
  onToggleSelectionMode,
  onToggleSelectId,
  onSelectMany,
  onClearSelection,
  onOpenPhoto,
  onBatchFavorite,
  onBatchMoveToAlbum,
  onBatchHide,
  onBatchDelete,
  onBatchCollage,
  onDropFiles,
}) => {
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos
      .filter((p) => {
        if (onlyFavorites && !p.isFavorite) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.caption.toLowerCase().includes(q) ||
          p.exif.device.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
  }, [photos, searchQuery, onlyFavorites]);

  const groups = useMemo(() => {
    const map = new Map<string, { key: string; title: string; items: PhotoItem[]; locations: Set<string> }>();
    for (const p of filteredPhotos) {
      const { key, title } = getGroupKeyAndTitle(p.takenAt, zoomLevel);
      let grp = map.get(key);
      if (!grp) {
        grp = { key, title, items: [], locations: new Set<string>() };
        map.set(key, grp);
      }
      grp.items.push(p);
      if (p.location && p.location !== 'Скриншоты') {
        grp.locations.add(p.location);
      }
    }
    return Array.from(map.values());
  }, [filteredPhotos, zoomLevel]);

  const totalSizeBytes = useMemo(
    () => filteredPhotos.reduce((acc, p) => acc + p.exif.sizeBytes, 0),
    [filteredPhotos]
  );

  const gridColsClass =
    zoomLevel === 'day'
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4'
      : zoomLevel === 'month'
        ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2'
        : 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-1.5';

  const tileRadiusClass =
    zoomLevel === 'day'
      ? 'rounded-[18px]'
      : zoomLevel === 'month'
        ? 'rounded-[12px]'
        : 'rounded-[8px]';

  const selectedArray = Array.from(selectedIds);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="relative min-h-[calc(100vh-140px)] pb-28 md:pb-16"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag & Drop Fullscreen Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-[var(--md-surface)]/88 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
          <div className="max-w-md w-full rounded-[28px] border-2 border-dashed border-[var(--md-primary)] bg-[var(--md-primary-container)]/40 p-10 text-center">
            <Upload className="w-10 h-10 mx-auto mb-3 text-[var(--md-primary)]" />
            <p className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
              Отпустите файлы для импорта
            </p>
            <p className="text-sm text-[var(--md-on-surface-variant)] mt-1">
              Фотографии сразу появятся в вашей ленте
            </p>
          </div>
        </div>
      )}

      {/* Workspace Control Bar (Search, Xiaomi Zoom Switcher, Favorites, Selection, M3 Theme) */}
      <div className="pt-5 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search Input (M3 Pill Search Bar) */}
        <div className="relative flex-1 max-w-xl">
          <Search className="w-[18px] h-[18px] absolute left-4 top-1/2 -translate-y-1/2 text-[var(--md-on-surface-variant)] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Поиск по месту, камере, тегам..."
            aria-label="Поиск фотографий"
            className="w-full h-11 pl-11 pr-10 rounded-full bg-[var(--md-surface-container-high)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:outline-2 focus:outline-[var(--md-primary)] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Очистить поиск"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Xiaomi Signature Timeline Zoom Switcher (M3 Segmented Button) */}
          <div
            role="group"
            aria-label="Масштаб ленты"
            className="inline-flex items-center p-1 rounded-full bg-[var(--md-surface-container-high)]"
          >
            {(
              [
                { id: 'day', label: 'День' },
                { id: 'month', label: 'Месяц' },
                { id: 'year', label: 'Год' },
              ] as const
            ).map((z) => {
              const active = zoomLevel === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => onZoomChange(z.id)}
                  className={`px-3.5 py-1.5 min-h-[34px] rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all m3-ease ${
                    active
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  {z.label}
                </button>
              );
            })}
          </div>

          {/* Favorites Quick Filter */}
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors m3-ease ${
              onlyFavorites
                ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
            <span>Избранное</span>
          </button>

          {/* Multi-Select Mode Toggle */}
          <button
            type="button"
            onClick={onToggleSelectionMode}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors m3-ease ${
              selectionMode
                ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{selectionMode ? 'Готово' : 'Выбрать'}</span>
          </button>

          {/* Material You Palette & Theme Menu Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowThemeMenu((s) => !s)}
              aria-label="Тема Material You"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-3 rounded-full bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] transition-colors"
            >
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">Тема</span>
            </button>

            {showThemeMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowThemeMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-64 z-40 rounded-[24px] bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)]/50 shadow-xl p-4">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--md-outline-variant)]/35">
                    <span className="text-sm font-semibold text-[var(--md-on-surface)]">
                      Оформление
                    </span>
                    <button
                      type="button"
                      onClick={onToggleDarkMode}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-xs font-medium whitespace-nowrap"
                    >
                      {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                      <span>{darkMode ? 'Светлая' : 'Тёмная'}</span>
                    </button>
                  </div>

                  <p className="text-xs text-[var(--md-on-surface-variant)] mb-2.5">
                    Палитра Material You
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PALETTE_SWATCHES.map((sw) => {
                      const isSelected = palette === sw.id;
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => onPaletteChange(sw.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-medium transition-colors ${
                            isSelected
                              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                              : 'bg-[var(--md-surface-container)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: sw.color }}
                          />
                          <span className="truncate">{sw.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Unboxed Gallery Summary Line */}
      <div className="pb-6 flex items-center justify-between text-xs text-[var(--md-on-surface-variant)]">
        <div className="flex items-center gap-2">
          <span className="font-mono-num">{filteredPhotos.length} снимков</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{formatBytes(totalSizeBytes)}</span>
          {onlyFavorites && (
            <>
              <span aria-hidden="true">·</span>
              <span>Только избранные</span>
            </>
          )}
        </div>
        <span className="hidden sm:inline">Перетащите фото в окно для быстрого добавления</span>
      </div>

      {/* Empty Search / Filter State */}
      {groups.length === 0 ? (
        <div className="rounded-[28px] bg-[var(--md-surface-container-low)] py-20 px-6 text-center">
          <p className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
            Снимки не найдены
          </p>
          <p className="text-sm text-[var(--md-on-surface-variant)] mt-1.5">
            Попробуйте изменить запрос или сбросить фильтр избранного.
          </p>
          {(searchQuery || onlyFavorites) && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setOnlyFavorites(false);
              }}
              className="mt-5 px-5 py-2.5 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-sm font-medium"
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      ) : (
        /* Xiaomi Chronological Timeline Groups */
        <div className="space-y-8">
          {groups.map((group) => {
            const locList = Array.from(group.locations).slice(0, 3).join(' · ');
            const groupIds = group.items.map((i) => i.id);
            const allGroupSelected =
              groupIds.length > 0 && groupIds.every((id) => selectedIds.has(id));

            return (
              <section key={group.key} aria-label={group.title}>
                {/* Sticky Date + Location Header */}
                <div className="flex items-baseline justify-between gap-4 mb-3">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
                    <h2 className="font-display text-base md:text-lg font-semibold text-[var(--md-on-surface)]">
                      {group.title}
                    </h2>
                    {locList && (
                      <span className="text-xs md:text-sm text-[var(--md-on-surface-variant)] truncate">
                        {locList}
                      </span>
                    )}
                    <span className="text-xs text-[var(--md-on-surface-variant)]/75 font-mono-num">
                      · {group.items.length}
                    </span>
                  </div>

                  {selectionMode && (
                    <button
                      type="button"
                      onClick={() => onSelectMany(groupIds)}
                      className="text-xs font-medium text-[var(--md-primary)] hover:underline whitespace-nowrap shrink-0"
                    >
                      {allGroupSelected ? 'Снять группу' : 'Выбрать группу'}
                    </button>
                  )}
                </div>

                {/* Photo Tiles Grid */}
                <div className={`grid ${gridColsClass}`}>
                  {group.items.map((photo) => {
                    const isSelected = selectedIds.has(photo.id);
                    return (
                      <div
                        key={photo.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (selectionMode) {
                            onToggleSelectId(photo.id);
                          } else {
                            onOpenPhoto(photo);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (selectionMode) onToggleSelectId(photo.id);
                            else onOpenPhoto(photo);
                          }
                        }}
                        className={`group relative aspect-square overflow-hidden ${tileRadiusClass} bg-[var(--md-surface-container)] cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] transition-transform duration-200 m3-ease ${
                          isSelected ? 'ring-[3px] ring-[var(--md-primary)] scale-[0.95]' : ''
                        }`}
                      >
                        <SafeImage
                          src={photo.src}
                          alt={photo.title}
                          fallbackTitle={photo.title}
                          loading="lazy"
                          className={`w-full h-full object-cover transition-transform duration-300 m3-ease ${
                            selectionMode ? '' : 'group-hover:scale-[1.04]'
                          }`}
                        />

                        {/* Hover subtle scrim & title on Day view */}
                        {zoomLevel === 'day' && !selectionMode && (
                          <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                            <p className="text-xs font-medium text-white truncate">{photo.title}</p>
                            <p className="text-[11px] text-white/80 truncate mt-0.5">
                              {photo.location} · {photo.exif.device}
                            </p>
                          </div>
                        )}

                        {/* Favorite Heart Indicator */}
                        {photo.isFavorite && !selectionMode && (
                          <span
                            aria-label="В избранном"
                            className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-black/45 backdrop-blur-xs flex items-center justify-center text-white"
                          >
                            <Heart className="w-3.5 h-3.5 fill-current" />
                          </span>
                        )}

                        {/* Selection Checkbox */}
                        {selectionMode && (
                          <span
                            aria-hidden="true"
                            className={`absolute top-2.5 left-2.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                                : 'bg-black/35 border-2 border-white/90 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Xiaomi Floating M3 Multi-Select Action Dock */}
      {selectionMode && (
        <div className="fixed bottom-[74px] md:bottom-6 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-2xl">
          <div className="rounded-[24px] bg-[var(--md-surface-container-highest)] border border-[var(--md-outline-variant)]/50 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClearSelection}
                aria-label="Снять выделение"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface)]"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-[var(--md-on-surface)] font-mono-num whitespace-nowrap">
                Выбрано: {selectedArray.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                disabled={selectedArray.length === 0}
                onClick={() => onBatchMoveToAlbum(selectedArray)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-secondary-container)] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <FolderInput className="w-3.5 h-3.5" />
                <span>В альбом</span>
              </button>

              <button
                type="button"
                disabled={selectedArray.length === 0}
                onClick={() => onBatchFavorite(selectedArray)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-secondary-container)] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Heart className="w-3.5 h-3.5" />
                <span>Избранное</span>
              </button>

              <button
                type="button"
                disabled={selectedArray.length < 2 || selectedArray.length > 4}
                onClick={() => onBatchCollage(selectedArray)}
                title="Выберите от 2 до 4 фото для коллажа"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-secondary-container)] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Коллаж</span>
              </button>

              <button
                type="button"
                disabled={selectedArray.length === 0}
                onClick={() => onBatchHide(selectedArray)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-secondary-container)] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Скрыть</span>
              </button>

              <button
                type="button"
                disabled={selectedArray.length === 0}
                onClick={() => onBatchDelete(selectedArray)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium bg-[var(--md-error-container)] text-[var(--md-on-error-container)] hover:opacity-90 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Удалить</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
