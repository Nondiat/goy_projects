import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] p-3 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'Изображение недоступно'}
      >
        <ImageOff className="w-5 h-5 opacity-70" />
        <span className="text-xs font-medium truncate max-w-full">
          {fallbackTitle || alt || 'Нет изображения'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
};
