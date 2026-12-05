import React from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { PhotoItem } from '../types/gallery';
import { SafeImage } from './SafeImage';
import { formatBytes } from '../lib/canvasEngine';

interface TrashViewProps {
  trashedPhotos: PhotoItem[];
  onRestore: (ids: string[]) => void;
  onPermanentDelete: (ids: string[]) => void;
  onEmptyTrash: () => void;
}

function getDaysLeft(trashedAt: string | null): number {
  if (!trashedAt) return 30;
  const elapsed = (Date.now() - new Date(trashedAt).getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(1, Math.min(30, Math.ceil(30 - elapsed)));
}

export const TrashView: React.FC<TrashViewProps> = ({
  trashedPhotos,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
}) => {
  const totalBytes = trashedPhotos.reduce((acc, p) => acc + p.exif.sizeBytes, 0);

  return (
    <div className="py-6 pb-28 md:pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--md-on-surface)]">
            Корзина
          </h1>
          <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 font-mono-num">
            {trashedPhotos.length} объектов · {formatBytes(totalBytes)} · Хранение до 30 дней
          </p>
        </div>

        {trashedPhotos.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRestore(trashedPhotos.map((p) => p.id))}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-sm font-medium whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Восстановить все</span>
            </button>
            <button
              type="button"
              onClick={onEmptyTrash}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-[var(--md-error-container)] text-[var(--md-on-error-container)] text-sm font-medium whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>Очистить</span>
            </button>
          </div>
        )}
      </div>

      {trashedPhotos.length === 0 ? (
        <div className="rounded-[28px] bg-[var(--md-surface-container-low)] py-20 px-6 text-center">
          <Trash2 className="w-10 h-10 mx-auto text-[var(--md-on-surface-variant)] opacity-55 mb-3" />
          <p className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
            Корзина пуста
          </p>
          <p className="text-sm text-[var(--md-on-surface-variant)] mt-1">
            Удалённые фотографии хранятся здесь 30 дней, после чего очищаются навсегда.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {trashedPhotos.map((photo) => {
            const daysLeft = getDaysLeft(photo.trashedAt);
            return (
              <div
                key={photo.id}
                className="rounded-[22px] bg-[var(--md-surface-container-low)] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-square bg-[var(--md-surface-container)]">
                  <SafeImage
                    src={photo.src}
                    alt={photo.title}
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/75 to-transparent">
                    <span className="text-xs font-mono-num text-white">
                      Осталось {daysLeft} дн.
                    </span>
                  </div>
                </div>
                <div className="p-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onRestore([photo.id])}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-xs font-medium whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Вернуть</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPermanentDelete([photo.id])}
                    aria-label={`Удалить навсегда ${photo.title}`}
                    className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--md-error-container)] text-[var(--md-on-error-container)] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
