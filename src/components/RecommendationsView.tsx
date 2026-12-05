import React, { useMemo } from 'react';
import { Camera, LayoutGrid, Play, SlidersHorizontal } from 'lucide-react';
import { MemoryStory, PhotoItem } from '../types/gallery';
import { SafeImage } from './SafeImage';

interface RecommendationsViewProps {
  photos: PhotoItem[];
  memories: MemoryStory[];
  onPlayMemory: (story: MemoryStory, photos: PhotoItem[]) => void;
  onOpenCollage: (initialIds?: string[]) => void;
  onOpenWatermarkEditor: (photo: PhotoItem) => void;
  onOpenFilterEditor: (photo: PhotoItem) => void;
}

export const RecommendationsView: React.FC<RecommendationsViewProps> = ({
  photos,
  memories,
  onPlayMemory,
  onOpenCollage,
  onOpenWatermarkEditor,
  onOpenFilterEditor,
}) => {
  const photoMap = useMemo(() => new Map(photos.map((p) => [p.id, p])), [photos]);
  const featuredPhoto = useMemo(
    () => photos.find((p) => p.albumId !== 'screenshots') ?? photos[0] ?? null,
    [photos]
  );

  const activeMemories = useMemo(() => {
    return memories
      .map((story) => ({
        story,
        items: story.photoIds
          .map((id) => photoMap.get(id))
          .filter((p): p is PhotoItem => Boolean(p)),
      }))
      .filter((entry) => entry.items.length > 0);
  }, [memories, photoMap]);

  return (
    <div className="py-6 pb-28 md:pb-16 space-y-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--md-on-surface)]">
          Рекомендации и творчество
        </h1>
        <p className="text-sm text-[var(--md-on-surface-variant)] mt-1">
          Подборки воспоминаний и фирменные инструменты обработки
        </p>
      </div>

      {/* Memories Section (Xiaomi Stories / Slideshows) */}
      <section aria-label="Воспоминания">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
            Воспоминания
          </h2>
          <span className="text-xs text-[var(--md-on-surface-variant)] font-mono-num">
            {activeMemories.length} подборки
          </span>
        </div>

        {activeMemories.length === 0 ? (
          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] p-10 text-center text-sm text-[var(--md-on-surface-variant)]">
            Добавьте фотографии, чтобы сформировать новые воспоминания.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {activeMemories.map(({ story, items }) => {
              const cover = items[0];
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => onPlayMemory(story, items)}
                  className="group relative aspect-[16/10] rounded-[28px] overflow-hidden bg-[var(--md-surface-container)] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
                >
                  <SafeImage
                    src={cover.src}
                    alt={story.title}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 m3-ease"
                  />
                  {/* Measured Contrast Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/32 to-transparent" />

                  {/* Play Button Affordance */}
                  <span className="absolute top-5 right-5 w-12 h-12 rounded-full bg-white/92 text-[#14171c] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </span>

                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <p className="text-xs text-white/80 font-mono-num">
                      {story.dateRange} · {items.length} снимков
                    </p>
                    <h3 className="font-display text-2xl font-bold text-white mt-1 text-balance">
                      {story.title}
                    </h3>
                    <p className="text-sm text-white/85 mt-1">{story.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Xiaomi Creativity Studio Tools */}
      <section aria-label="Творческая студия">
        <h2 className="font-display text-lg font-semibold text-[var(--md-on-surface)] mb-4">
          Творческие инструменты
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Collage Maker */}
          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center">
                <LayoutGrid className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[var(--md-on-surface)]">
                  Конструктор коллажей
                </h3>
                <p className="text-sm text-[var(--md-on-surface-variant)] mt-1 leading-relaxed">
                  Объедините 2–4 снимка в сетку, асимметричный постер или киноленту с сохранением в PNG.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={photos.length < 2}
              onClick={() => onOpenCollage()}
              className="w-full py-2.5 px-4 rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] text-sm font-medium hover:opacity-92 disabled:opacity-40 transition-opacity"
            >
              Создать коллаж
            </button>
          </div>

          {/* Xiaomi / Leica EXIF Frame Watermark */}
          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[var(--md-on-surface)]">
                  Рамка Leica / Xiaomi
                </h3>
                <p className="text-sm text-[var(--md-on-surface-variant)] mt-1 leading-relaxed">
                  Добавьте фирменную светлую или тёмную рамку с параметрами объектива, выдержки и ISO.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!featuredPhoto}
              onClick={() => featuredPhoto && onOpenWatermarkEditor(featuredPhoto)}
              className="w-full py-2.5 px-4 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Оформить снимок
            </button>
          </div>

          {/* Leica Color Filters */}
          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[var(--md-on-surface)]">
                  Цветокоррекция и плёнка
                </h3>
                <p className="text-sm text-[var(--md-on-surface-variant)] mt-1 leading-relaxed">
                  Фильтры Leica Vibrant, Authentic, Ч/Б HC, виньетка, поворот и точная настройка экспозиции.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!featuredPhoto}
              onClick={() => featuredPhoto && onOpenFilterEditor(featuredPhoto)}
              className="w-full py-2.5 px-4 rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              Открыть редактор
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
