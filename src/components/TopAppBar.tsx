import React, { useRef } from 'react';
import { FolderOpen, Image as ImageIcon, Plus, Sparkles, Trash2 } from 'lucide-react';
import { GalleryTab } from '../types/gallery';

interface TopAppBarProps {
  activeTab: GalleryTab;
  onTabChange: (tab: GalleryTab) => void;
  onUploadFiles: (files: FileList) => void;
  trashCount: number;
}

const NAV_ITEMS: { id: GalleryTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'photos', label: 'Фото', icon: ImageIcon },
  { id: 'albums', label: 'Альбомы', icon: FolderOpen },
  { id: 'recommended', label: 'Рекомендации', icon: Sparkles },
  { id: 'trash', label: 'Корзина', icon: Trash2 },
];

export const TopAppBar: React.FC<TopAppBarProps> = ({
  activeTab,
  onTabChange,
  onUploadFiles,
  trashCount,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-label="Загрузить фотографии"
      />

      {/* Desktop & Mobile Top App Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[var(--md-surface)]/92 backdrop-blur-md border-b border-[var(--md-outline-variant)]/45">
        <div className="max-w-[1440px] mx-auto h-full px-4 md:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('photos')}
            className="font-display text-lg md:text-xl font-bold tracking-tight text-[var(--md-on-surface)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--md-primary)] rounded-md"
          >
            Галерея
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links (Desktop) */}
          <nav
            aria-label="Основная навигация"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors m3-ease focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--md-primary)] rounded-sm ${
                    isActive
                      ? 'text-[var(--md-primary)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  {item.label}
                  {item.id === 'trash' && trashCount > 0 ? ` (${trashCount})` : ''}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[13px] h-[3px] rounded-t-full bg-[var(--md-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] text-sm font-medium whitespace-nowrap shrink-0 hover:opacity-92 active:scale-[0.98] transition-all m3-ease focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Добавить фото</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Material Design 3 Bottom Navigation Bar (Thumb Zone) */}
      <nav
        aria-label="Нижняя навигация"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[62px] bg-[var(--md-surface-container)]/95 backdrop-blur-md border-t border-[var(--md-outline-variant)]/40"
      >
        <div className="grid grid-cols-4 h-full px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]"
              >
                <span
                  className={`flex items-center justify-center w-14 h-7 rounded-full transition-colors m3-ease ${
                    isActive
                      ? 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
                      : 'text-[var(--md-on-surface-variant)]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span
                  className={`text-[11px] leading-tight whitespace-nowrap truncate max-w-[82px] ${
                    isActive
                      ? 'font-semibold text-[var(--md-on-surface)]'
                      : 'font-medium text-[var(--md-on-surface-variant)]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
