import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Eye,
  FolderPlus,
  HardDrive,
  Heart,
  Image as ImageIcon,
  Lock,
  MonitorSmartphone,
  Pencil,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { CustomAlbum, PhotoItem } from '../types/gallery';
import { SafeImage } from './SafeImage';
import { formatBytes } from '../lib/canvasEngine';

interface AlbumsViewProps {
  photos: PhotoItem[];
  hiddenPhotos: PhotoItem[];
  trashedPhotos: PhotoItem[];
  customAlbums: CustomAlbum[];
  vaultUnlocked: boolean;
  onRequestVaultUnlock: () => void;
  onLockVault: () => void;
  onRequestChangePin: () => void;
  onCreateAlbum: (name: string) => void;
  onRenameAlbum: (albumId: string, name: string) => void;
  onDeleteAlbum: (albumId: string) => void;
  onOpenPhoto: (photo: PhotoItem, list: PhotoItem[]) => void;
  onUnhidePhoto: (id: string) => void;
  onTrashPhotos: (ids: string[]) => void;
  onEmptyTrash: () => void;
}

type ActiveAlbumKey =
  | null
  | { type: 'system'; id: 'all' | 'camera' | 'favorites' | 'screenshots' }
  | { type: 'custom'; id: string }
  | { type: 'vault' }
  | { type: 'cleaner' };

export const AlbumsView: React.FC<AlbumsViewProps> = ({
  photos,
  hiddenPhotos,
  trashedPhotos,
  customAlbums,
  vaultUnlocked,
  onRequestVaultUnlock,
  onLockVault,
  onRequestChangePin,
  onCreateAlbum,
  onRenameAlbum,
  onDeleteAlbum,
  onOpenPhoto,
  onUnhidePhoto,
  onTrashPhotos,
  onEmptyTrash,
}) => {
  const [activeView, setActiveView] = useState<ActiveAlbumKey>(null);
  const [showNewAlbumModal, setShowNewAlbumModal] = useState(false);
  const [albumNameInput, setAlbumNameInput] = useState('');
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');

  const systemAlbums = useMemo(() => {
    const cameraItems = photos.filter((p) => p.albumId !== 'screenshots');
    const favoriteItems = photos.filter((p) => p.isFavorite);
    const screenshotItems = photos.filter((p) => p.albumId === 'screenshots');

    return [
      { id: 'all' as const, name: 'Все фото', items: photos, icon: ImageIcon },
      { id: 'camera' as const, name: 'Камера', items: cameraItems, icon: Camera },
      { id: 'favorites' as const, name: 'Избранное', items: favoriteItems, icon: Heart },
      { id: 'screenshots' as const, name: 'Скриншоты', items: screenshotItems, icon: MonitorSmartphone },
    ];
  }, [photos]);

  const storageStats = useMemo(() => {
    const allActiveBytes = photos.reduce((s, p) => s + p.exif.sizeBytes, 0);
    const hiddenBytes = hiddenPhotos.reduce((s, p) => s + p.exif.sizeBytes, 0);
    const trashBytes = trashedPhotos.reduce((s, p) => s + p.exif.sizeBytes, 0);
    const screenshots = photos.filter((p) => p.albumId === 'screenshots');
    const screenshotBytes = screenshots.reduce((s, p) => s + p.exif.sizeBytes, 0);
    const largePhotos = photos
      .filter((p) => p.exif.sizeBytes >= 4_500_000)
      .sort((a, b) => b.exif.sizeBytes - a.exif.sizeBytes);
    return {
      totalBytes: allActiveBytes + hiddenBytes + trashBytes,
      screenshots,
      screenshotBytes,
      trashBytes,
      largePhotos,
    };
  }, [photos, hiddenPhotos, trashedPhotos]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = albumNameInput.trim();
    if (!trimmed) return;
    onCreateAlbum(trimmed);
    setAlbumNameInput('');
    setShowNewAlbumModal(false);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlbumId || !renameInput.trim()) return;
    onRenameAlbum(editingAlbumId, renameInput.trim());
    setEditingAlbumId(null);
    setRenameInput('');
  };

  // --- Detail view for Cleaner ---
  if (activeView?.type === 'cleaner') {
    return (
      <div className="py-6 pb-28 md:pb-16 space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView(null)}
            aria-label="Назад к альбомам"
            className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--md-on-surface)]">
              Очистка памяти
            </h1>
            <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-num">
              Всего занято: {formatBytes(storageStats.totalBytes)} · {photos.length + hiddenPhotos.length + trashedPhotos.length} файлов
            </p>
          </div>
        </div>

        {/* 3 Clean M3 Storage Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-[var(--md-on-surface-variant)]">Снимки экрана</p>
              <p className="font-display text-2xl font-bold text-[var(--md-on-surface)] font-mono-num mt-1">
                {formatBytes(storageStats.screenshotBytes)}
              </p>
              <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 font-mono-num">
                {storageStats.screenshots.length} скриншотов
              </p>
            </div>
            <button
              type="button"
              disabled={storageStats.screenshots.length === 0}
              onClick={() => onTrashPhotos(storageStats.screenshots.map((s) => s.id))}
              className="w-full py-2.5 px-4 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Переместить в корзину
            </button>
          </div>

          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-[var(--md-on-surface-variant)]">Корзина</p>
              <p className="font-display text-2xl font-bold text-[var(--md-on-surface)] font-mono-num mt-1">
                {formatBytes(storageStats.trashBytes)}
              </p>
              <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 font-mono-num">
                {trashedPhotos.length} удалённых объектов
              </p>
            </div>
            <button
              type="button"
              disabled={trashedPhotos.length === 0}
              onClick={onEmptyTrash}
              className="w-full py-2.5 px-4 rounded-full bg-[var(--md-error-container)] text-[var(--md-on-error-container)] text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Очистить корзину
            </button>
          </div>

          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-[var(--md-on-surface-variant)]">Крупные снимки (&gt;4.5 МБ)</p>
              <p className="font-display text-2xl font-bold text-[var(--md-on-surface)] font-mono-num mt-1">
                {storageStats.largePhotos.length}
              </p>
              <p className="text-xs text-[var(--md-on-surface-variant)] mt-1">
                Оригиналы высокого разрешения
              </p>
            </div>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Нажмите на снимок ниже, чтобы просмотреть или удалить
            </p>
          </div>
        </div>

        {/* Large files list */}
        <section>
          <h2 className="font-display text-base font-semibold text-[var(--md-on-surface)] mb-3">
            Самые крупные файлы
          </h2>
          {storageStats.largePhotos.length === 0 ? (
            <p className="text-sm text-[var(--md-on-surface-variant)]">Крупных файлов не обнаружено.</p>
          ) : (
            <div className="divide-y divide-[var(--md-outline-variant)]/35 rounded-[24px] bg-[var(--md-surface-container-low)] overflow-hidden">
              {storageStats.largePhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="flex items-center justify-between gap-4 p-3.5 hover:bg-[var(--md-surface-container)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPhoto(photo, storageStats.largePhotos)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                  >
                    <SafeImage
                      src={photo.src}
                      alt={photo.title}
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--md-on-surface)] truncate">
                        {photo.title}
                      </p>
                      <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-num">
                        {formatBytes(photo.exif.sizeBytes)} · {photo.exif.width}×{photo.exif.height}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTrashPhotos([photo.id])}
                    aria-label={`Удалить ${photo.title}`}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-error-container)] hover:text-[var(--md-on-error-container)] transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // --- Detail view for Private Vault ---
  if (activeView?.type === 'vault') {
    if (!vaultUnlocked) {
      setActiveView(null);
      return null;
    }
    return (
      <div className="py-6 pb-28 md:pb-16 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView(null)}
              aria-label="Назад к альбомам"
              className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-xl font-bold text-[var(--md-on-surface)]">
                Скрытый альбом
              </h1>
              <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-num">
                {hiddenPhotos.length} скрытых снимков · Защищено PIN-кодом
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRequestChangePin}
              className="px-4 py-2 rounded-full bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] text-xs font-medium whitespace-nowrap"
            >
              Сменить PIN
            </button>
            <button
              type="button"
              onClick={() => {
                onLockVault();
                setActiveView(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] text-xs font-semibold whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Заблокировать</span>
            </button>
          </div>
        </div>

        {hiddenPhotos.length === 0 ? (
          <div className="rounded-[28px] bg-[var(--md-surface-container-low)] py-16 px-6 text-center">
            <ShieldCheck className="w-10 h-10 mx-auto text-[var(--md-primary)] mb-3" />
            <p className="font-display text-base font-semibold text-[var(--md-on-surface)]">
              В скрытом альбоме пока пусто
            </p>
            <p className="text-sm text-[var(--md-on-surface-variant)] mt-1">
              Выберите любые фотографии в ленте и нажмите «Скрыть», чтобы перенести их сюда.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {hiddenPhotos.map((photo) => (
              <div
                key={photo.id}
                className="group relative aspect-square rounded-[18px] overflow-hidden bg-[var(--md-surface-container)]"
              >
                <button
                  type="button"
                  onClick={() => onOpenPhoto(photo, hiddenPhotos)}
                  className="w-full h-full block"
                >
                  <SafeImage
                    src={photo.src}
                    alt={photo.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onUnhidePhoto(photo.id)}
                  className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-sm text-white text-xs font-medium hover:bg-black/80"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Показать</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- Detail view for System or Custom Album ---
  if (activeView) {
    let title = '';
    let albumPhotos: PhotoItem[] = [];
    let isCustom = false;
    let customId = '';

    if (activeView.type === 'system') {
      const found = systemAlbums.find((a) => a.id === activeView.id);
      title = found?.name ?? 'Альбом';
      albumPhotos = found?.items ?? [];
    } else if (activeView.type === 'custom') {
      const found = customAlbums.find((a) => a.id === activeView.id);
      title = found?.name ?? 'Альбом';
      albumPhotos = photos.filter((p) => p.albumId === activeView.id);
      isCustom = true;
      customId = activeView.id;
    }

    return (
      <div className="py-6 pb-28 md:pb-16 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView(null)}
              aria-label="Назад к альбомам"
              className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-xl font-bold text-[var(--md-on-surface)]">{title}</h1>
              <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-num">
                {albumPhotos.length} снимков
              </p>
            </div>
          </div>

          {isCustom && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingAlbumId(customId);
                  setRenameInput(title);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] text-xs font-medium"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Переименовать</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAlbum(customId);
                  setActiveView(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--md-error-container)] text-[var(--md-on-error-container)] text-xs font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Удалить альбом</span>
              </button>
            </div>
          )}
        </div>

        {albumPhotos.length === 0 ? (
          <div className="rounded-[28px] bg-[var(--md-surface-container-low)] py-16 px-6 text-center">
            <p className="font-display text-base font-semibold text-[var(--md-on-surface)]">
              В этом альбоме пока нет фотографий
            </p>
            <p className="text-sm text-[var(--md-on-surface-variant)] mt-1">
              Выделите снимки в ленте и нажмите «В альбом», чтобы добавить их сюда.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {albumPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onOpenPhoto(photo, albumPhotos)}
                className="group relative aspect-square rounded-[18px] overflow-hidden bg-[var(--md-surface-container)] text-left focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]"
              >
                <SafeImage
                  src={photo.src}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-200 m3-ease"
                />
                {photo.isFavorite && (
                  <span className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-black/45 flex items-center justify-center text-white">
                    <Heart className="w-3.5 h-3.5 fill-current" />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Rename Modal */}
        {editingAlbumId && (
          <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleRenameSubmit}
              className="w-full max-w-sm rounded-[28px] bg-[var(--md-surface-container-low)] p-6 space-y-5 shadow-2xl"
            >
              <h2 className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
                Переименовать альбом
              </h2>
              <input
                type="text"
                autoFocus
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                placeholder="Название альбома"
                className="w-full h-12 px-4 rounded-2xl bg-[var(--md-surface-container-highest)] text-sm text-[var(--md-on-surface)] focus:outline-2 focus:outline-[var(--md-primary)]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAlbumId(null)}
                  className="px-4 py-2 rounded-full text-sm font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--md-primary)] text-[var(--md-on-primary)]"
                >
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // --- Main Albums Overview ---
  return (
    <div className="py-6 pb-28 md:pb-16 space-y-10">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--md-on-surface)]">
            Альбомы
          </h1>
          <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 font-mono-num">
            {systemAlbums.length + customAlbums.length} альбомов · {photos.length} фото
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewAlbumModal(true)}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-sm font-medium whitespace-nowrap hover:opacity-90 transition-opacity"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Новый альбом</span>
        </button>
      </div>

      {/* System Albums Grid */}
      <section aria-label="Системные альбомы">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {systemAlbums.map((alb) => {
            const cover = alb.items[0];
            const Icon = alb.icon;
            return (
              <button
                key={alb.id}
                type="button"
                onClick={() => setActiveView({ type: 'system', id: alb.id })}
                className="group text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] rounded-[22px]"
              >
                <div className="aspect-square rounded-[22px] overflow-hidden bg-[var(--md-surface-container)] relative">
                  {cover ? (
                    <SafeImage
                      src={cover.src}
                      alt={alb.name}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 m3-ease"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--md-on-surface-variant)]">
                      <Icon className="w-8 h-8 opacity-50" />
                    </div>
                  )}
                </div>
                <div className="mt-2.5 px-1">
                  <p className="text-sm font-semibold text-[var(--md-on-surface)] truncate">
                    {alb.name}
                  </p>
                  <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-num">
                    {alb.items.length}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Custom User Albums */}
      <section aria-label="Мои альбомы">
        <h2 className="font-display text-base font-semibold text-[var(--md-on-surface)] mb-4">
          Мои альбомы
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {customAlbums.map((alb) => {
            const items = photos.filter((p) => p.albumId === alb.id);
            const cover = items[0];
            return (
              <button
                key={alb.id}
                type="button"
                onClick={() => setActiveView({ type: 'custom', id: alb.id })}
                className="group text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] rounded-[22px]"
              >
                <div className="aspect-[4/3] rounded-[22px] overflow-hidden bg-[var(--md-surface-container)]">
                  {cover ? (
                    <SafeImage
                      src={cover.src}
                      alt={alb.name}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 m3-ease"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--md-on-surface-variant)]">
                      <ImageIcon className="w-7 h-7 opacity-40" />
                    </div>
                  )}
                </div>
                <div className="mt-2.5 px-1">
                  <p className="text-sm font-semibold text-[var(--md-on-surface)] truncate">
                    {alb.name}
                  </p>
                  <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-num">
                    {items.length} снимков
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Xiaomi Utilities: Private Vault & Memory Cleaner */}
      <section aria-label="Инструменты галереи">
        <h2 className="font-display text-base font-semibold text-[var(--md-on-surface)] mb-4">
          Инструменты
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Private Vault Card */}
          <button
            type="button"
            onClick={() => {
              if (vaultUnlocked) {
                setActiveView({ type: 'vault' });
              } else {
                onRequestVaultUnlock();
              }
            }}
            className="flex items-center justify-between gap-4 p-5 rounded-[24px] bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] transition-colors text-left"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center shrink-0">
                {vaultUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-semibold text-[var(--md-on-surface)]">
                  Скрытый альбом
                </p>
                <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5 truncate">
                  {vaultUnlocked
                    ? `Открыт · ${hiddenPhotos.length} скрытых фото`
                    : `Защищён PIN-кодом · ${hiddenPhotos.length} скрытых фото`}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[var(--md-primary)] whitespace-nowrap shrink-0">
              {vaultUnlocked ? 'Открыть' : 'Разблокировать'}
            </span>
          </button>

          {/* Xiaomi Memory Cleaner Card */}
          <button
            type="button"
            onClick={() => setActiveView({ type: 'cleaner' })}
            className="flex items-center justify-between gap-4 p-5 rounded-[24px] bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)] transition-colors text-left"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] flex items-center justify-center shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-semibold text-[var(--md-on-surface)]">
                  Очистка памяти
                </p>
                <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5 font-mono-num truncate">
                  Занято {formatBytes(storageStats.totalBytes)} · {storageStats.screenshots.length} скриншотов
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[var(--md-primary)] whitespace-nowrap shrink-0">
              Проверить
            </span>
          </button>
        </div>
      </section>

      {/* Create New Album Dialog */}
      {showNewAlbumModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-sm rounded-[28px] bg-[var(--md-surface-container-low)] p-6 space-y-5 shadow-2xl"
          >
            <h2 className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
              Новый альбом
            </h2>
            <input
              type="text"
              autoFocus
              value={albumNameInput}
              onChange={(e) => setAlbumNameInput(e.target.value)}
              placeholder="Например: Отпуск, Рабочее, Рецепты"
              className="w-full h-12 px-4 rounded-2xl bg-[var(--md-surface-container-highest)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:outline-2 focus:outline-[var(--md-primary)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowNewAlbumModal(false);
                  setAlbumNameInput('');
                }}
                className="px-4 py-2 rounded-full text-sm font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={!albumNameInput.trim()}
                className="px-5 py-2 rounded-full text-sm font-medium bg-[var(--md-primary)] text-[var(--md-on-primary)] disabled:opacity-40"
              >
                Создать
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
