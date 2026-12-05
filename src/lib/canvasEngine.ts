import { CollageLayoutId, EditorSettings, ExifInfo, FilterPresetId } from '../types/gallery';

export interface FilterPreset {
  id: FilterPresetId;
  label: string;
  brightness: number;
  contrast: number;
  saturation: number;
  sepia: number;
  grayscale: number;
  hueRotate: number;
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'original', label: 'Оригинал', brightness: 100, contrast: 100, saturation: 100, sepia: 0, grayscale: 0, hueRotate: 0 },
  { id: 'leica-vibrant', label: 'Leica Vibrant', brightness: 104, contrast: 112, saturation: 122, sepia: 4, grayscale: 0, hueRotate: 0 },
  { id: 'leica-authentic', label: 'Leica Authentic', brightness: 97, contrast: 118, saturation: 92, sepia: 10, grayscale: 0, hueRotate: -2 },
  { id: 'leica-bw-hc', label: 'Leica BW HC', brightness: 102, contrast: 135, saturation: 0, sepia: 0, grayscale: 100, hueRotate: 0 },
  { id: 'film-gold', label: 'Плёнка 200', brightness: 103, contrast: 106, saturation: 108, sepia: 24, grayscale: 0, hueRotate: -5 },
  { id: 'warm-sunset', label: 'Закат', brightness: 102, contrast: 108, saturation: 120, sepia: 28, grayscale: 0, hueRotate: -8 },
  { id: 'cyber-night', label: 'Ночь', brightness: 96, contrast: 120, saturation: 116, sepia: 0, grayscale: 0, hueRotate: 14 },
  { id: 'soft-pastel', label: 'Пастель', brightness: 108, contrast: 92, saturation: 88, sepia: 8, grayscale: 0, hueRotate: 4 },
];

export const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  rotate: 0,
  straighten: 0,
  flipH: false,
  flipV: false,
  cropRatio: 'free',
  filterId: 'original',
  filterIntensity: 100,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  vignette: 0,
  watermark: 'none',
};

export function buildCssFilter(settings: EditorSettings): string {
  const preset = FILTER_PRESETS.find((p) => p.id === settings.filterId) ?? FILTER_PRESETS[0];
  const k = settings.filterIntensity / 100;

  const baseBright = 100 + (preset.brightness - 100) * k + settings.brightness;
  const baseContrast = 100 + (preset.contrast - 100) * k + settings.contrast;
  const baseSat = Math.max(0, 100 + (preset.saturation - 100) * k + settings.saturation);
  const baseSepia = Math.max(0, preset.sepia * k + Math.max(0, settings.warmth * 0.7));
  const baseGray = Math.max(0, preset.grayscale * k);
  const baseHue = preset.hueRotate * k + (settings.warmth < 0 ? settings.warmth * 0.6 : 0);

  return `brightness(${Math.max(20, baseBright).toFixed(0)}%) contrast(${Math.max(30, baseContrast).toFixed(0)}%) saturate(${baseSat.toFixed(0)}%) sepia(${Math.min(100, baseSepia).toFixed(0)}%) grayscale(${Math.min(100, baseGray).toFixed(0)}%) hue-rotate(${baseHue.toFixed(1)}deg)`;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function getTargetRatio(cropRatio: EditorSettings['cropRatio'], origW: number, origH: number): number {
  switch (cropRatio) {
    case '1:1':
      return 1;
    case '4:3':
      return 4 / 3;
    case '16:9':
      return 16 / 9;
    case '3:4':
      return 3 / 4;
    default:
      return origW / origH;
  }
}

export async function renderEditedPhotoToDataUrl(
  src: string,
  settings: EditorSettings,
  exif: ExifInfo,
  takenAtIso: string,
  maxDimension = 1600
): Promise<{ dataUrl: string; width: number; height: number; sizeBytes: number }> {
  const img = await loadImageElement(src);
  const isRotated90 = Math.abs(settings.rotate % 180) === 90;
  const effW = isRotated90 ? img.naturalHeight : img.naturalWidth;
  const effH = isRotated90 ? img.naturalWidth : img.naturalHeight;

  const targetRatio = getTargetRatio(settings.cropRatio, effW, effH);
  let cropW = effW;
  let cropH = effH;

  if (effW / effH > targetRatio) {
    cropW = Math.round(effH * targetRatio);
  } else {
    cropH = Math.round(effW / targetRatio);
  }

  const scale = Math.min(1, maxDimension / Math.max(cropW, cropH));
  const outPhotoW = Math.max(1, Math.round(cropW * scale));
  const outPhotoH = Math.max(1, Math.round(cropH * scale));

  const hasWatermark = settings.watermark !== 'none';
  const framePad = hasWatermark ? Math.round(Math.min(outPhotoW, outPhotoH) * 0.032) : 0;
  const footerHeight = hasWatermark ? Math.max(84, Math.round(outPhotoW * 0.125)) : 0;

  const canvas = document.createElement('canvas');
  canvas.width = outPhotoW + framePad * 2;
  canvas.height = outPhotoH + framePad + footerHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const isDarkFrame = settings.watermark === 'leica-dark';
  if (hasWatermark) {
    ctx.fillStyle = isDarkFrame ? '#121316' : '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Draw filtered & transformed photo inside clipped photo box
  ctx.save();
  ctx.beginPath();
  ctx.rect(framePad, framePad, outPhotoW, outPhotoH);
  ctx.clip();

  ctx.translate(framePad + outPhotoW / 2, framePad + outPhotoH / 2);
  const totalRad = ((settings.rotate + settings.straighten) * Math.PI) / 180;
  ctx.rotate(totalRad);

  // Compensate zoom slightly when straightening so corners never show gaps
  const straightenScale =
    settings.straighten !== 0
      ? 1 + Math.abs(Math.sin((settings.straighten * Math.PI) / 180)) * 0.45
      : 1;
  ctx.scale(
    (settings.flipH ? -1 : 1) * scale * straightenScale,
    (settings.flipV ? -1 : 1) * scale * straightenScale
  );

  ctx.filter = buildCssFilter(settings);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.filter = 'none';
  ctx.restore();

  // Optional Vignette
  if (settings.vignette > 0) {
    ctx.save();
    const cx = framePad + outPhotoW / 2;
    const cy = framePad + outPhotoH / 2;
    const maxR = Math.hypot(outPhotoW, outPhotoH) * 0.56;
    const grad = ctx.createRadialGradient(cx, cy, maxR * 0.35, cx, cy, maxR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(settings.vignette / 100) * 0.85})`);
    ctx.fillStyle = grad;
    ctx.fillRect(framePad, framePad, outPhotoW, outPhotoH);
    ctx.restore();
  }

  // Xiaomi × Leica authentic EXIF watermark frame
  if (hasWatermark) {
    const footerTop = framePad + outPhotoH;
    const centerY = footerTop + footerHeight / 2;
    const padX = framePad + Math.max(12, Math.round(outPhotoW * 0.02));
    const fgPrimary = isDarkFrame ? '#f5f5f7' : '#141518';
    const fgMuted = isDarkFrame ? '#9ea3ae' : '#656972';
    const dividerColor = isDarkFrame ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)';

    const titleSize = Math.max(15, Math.round(footerHeight * 0.25));
    const subSize = Math.max(11, Math.round(footerHeight * 0.16));

    // Left: Device + Lens
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fgPrimary;
    ctx.font = `700 ${titleSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(exif.device.toUpperCase(), padX, centerY - subSize * 0.72);

    ctx.fillStyle = fgMuted;
    ctx.font = `500 ${subSize}px "Manrope", system-ui, sans-serif`;
    ctx.fillText(exif.lens, padX, centerY + titleSize * 0.62);

    // Right: Leica red dot emblem + vertical divider + EXIF specs
    const specsLine = `${exif.focalLength}  ${exif.aperture}  ${exif.shutter}  ISO${exif.iso}`;
    const dt = new Date(takenAtIso);
    const dateLine = `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getDate()).padStart(2, '0')}  ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

    ctx.textAlign = 'right';
    ctx.fillStyle = fgPrimary;
    ctx.font = `600 ${Math.max(12, Math.round(footerHeight * 0.19))}px "JetBrains Mono", monospace`;
    ctx.fillText(specsLine, canvas.width - padX, centerY - subSize * 0.65);

    ctx.fillStyle = fgMuted;
    ctx.font = `400 ${subSize}px "JetBrains Mono", monospace`;
    ctx.fillText(dateLine, canvas.width - padX, centerY + subSize * 0.85);

    const specsWidth = ctx.measureText(specsLine).width;
    const dividerX = canvas.width - padX - specsWidth - Math.max(14, Math.round(footerHeight * 0.22));
    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = Math.max(1.5, footerHeight * 0.018);
    ctx.beginPath();
    ctx.moveTo(dividerX, centerY - footerHeight * 0.24);
    ctx.lineTo(dividerX, centerY + footerHeight * 0.24);
    ctx.stroke();

    // Leica red emblem circle
    const dotRadius = Math.max(9, Math.round(footerHeight * 0.19));
    const dotX = dividerX - Math.max(14, Math.round(footerHeight * 0.22)) - dotRadius;
    ctx.fillStyle = '#e02424';
    ctx.beginPath();
    ctx.arc(dotX, centerY, dotRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `italic 700 ${Math.max(7, Math.round(dotRadius * 0.72))}px Georgia, serif`;
    ctx.fillText('Leica', dotX, centerY + 1);
    ctx.textAlign = 'left';
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const sizeBytes = Math.round((dataUrl.length * 3) / 4);
  return { dataUrl, width: canvas.width, height: canvas.height, sizeBytes };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let drawX = x;
  let drawY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    drawX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    drawY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

export async function renderCollageToDataUrl(
  srcs: string[],
  layout: CollageLayoutId,
  gap: number,
  radius: number,
  bgColor: string,
  includeCaption: boolean
): Promise<{ dataUrl: string; width: number; height: number; sizeBytes: number }> {
  const images = await Promise.all(srcs.map((s) => loadImageElement(s)));
  const width = 1200;
  const height = layout === 'filmstrip' ? 1480 : 1200;
  const footerH = includeCaption ? 96 : 0;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height + footerH;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pad = Math.max(16, gap);
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  if (layout === 'two-col') {
    const colW = (innerW - gap) / 2;
    if (images[0]) drawCoverImage(ctx, images[0], pad, pad, colW, innerH, radius);
    if (images[1]) drawCoverImage(ctx, images[1], pad + colW + gap, pad, colW, innerH, radius);
  } else if (layout === 'three-hero') {
    const topH = innerH * 0.56 - gap / 2;
    const botH = innerH - topH - gap;
    const colW = (innerW - gap) / 2;
    if (images[0]) drawCoverImage(ctx, images[0], pad, pad, innerW, topH, radius);
    if (images[1]) drawCoverImage(ctx, images[1], pad, pad + topH + gap, colW, botH, radius);
    if (images[2] || images[0]) {
      drawCoverImage(ctx, images[2] ?? images[0], pad + colW + gap, pad + topH + gap, colW, botH, radius);
    }
  } else if (layout === 'grid-2x2') {
    const cellW = (innerW - gap) / 2;
    const cellH = (innerH - gap) / 2;
    const slots = [
      [pad, pad],
      [pad + cellW + gap, pad],
      [pad, pad + cellH + gap],
      [pad + cellW + gap, pad + cellH + gap],
    ];
    slots.forEach(([sx, sy], idx) => {
      const target = images[idx % images.length];
      if (target) drawCoverImage(ctx, target, sx, sy, cellW, cellH, radius);
    });
  } else if (layout === 'filmstrip') {
    const count = Math.min(3, Math.max(2, images.length));
    const rowH = (innerH - gap * (count - 1)) / count;
    for (let i = 0; i < count; i++) {
      const target = images[i % images.length];
      if (target) drawCoverImage(ctx, target, pad, pad + i * (rowH + gap), innerW, rowH, radius);
    }
  }

  if (includeCaption) {
    const isDark = bgColor === '#14161a';
    ctx.fillStyle = isDark ? '#e6e8ee' : '#1b1d22';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('ГАЛЕРЕЯ · КОЛЛАЖ', pad, height + footerH / 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = isDark ? '#98a0b0' : '#646b78';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    const now = new Date();
    const label = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    ctx.fillText(label, width - pad, height + footerH / 2);
    ctx.textAlign = 'left';
  }

  const dataUrl = canvas.toDataURL('image/png');
  const sizeBytes = Math.round((dataUrl.length * 3) / 4);
  return { dataUrl, width: canvas.width, height: canvas.height, sizeBytes };
}

export function generateScreenshotAsset(variant: 'weather' | 'music'): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  if (variant === 'weather') {
    const grad = ctx.createLinearGradient(0, 0, 0, 1280);
    grad.addColorStop(0, '#1e3c72');
    grad.addColorStop(0.55, '#2a5298');
    grad.addColorStop(1, '#5882c1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 1280);

    // Subtle status bar
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('09:41', 48, 64);
    ctx.textAlign = 'right';
    ctx.fillText('5G · 92%', 672, 64);
    ctx.textAlign = 'left';

    // City & Temp
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 42px sans-serif';
    ctx.fillText('Сочи', 56, 180);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '400 26px sans-serif';
    ctx.fillText('Малооблачно · Ощущается как +19°', 56, 224);

    ctx.fillStyle = '#ffffff';
    ctx.font = '300 180px sans-serif';
    ctx.fillText('21°', 48, 430);

    // Glass forecast cards
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(44, 520, 632, 240, 36);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('Почасовой прогноз', 76, 574);

    const hours = ['10:00', '12:00', '14:00', '16:00', '18:00'];
    const temps = ['20°', '22°', '23°', '21°', '18°'];
    hours.forEach((h, i) => {
      const x = 84 + i * 120;
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '500 22px monospace';
      ctx.fillText(h, x, 640);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 30px sans-serif';
      ctx.fillText(temps[i], x + 6, 704);
    });

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(44, 796, 632, 340, 36);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('Прогноз на 5 дней', 76, 850);

    const days = [
      ['Сегодня', '16° / 23°'],
      ['Завтра', '15° / 21°'],
      ['Понедельник', '14° / 20°'],
      ['Вторник', '17° / 24°'],
    ];
    days.forEach(([d, t], i) => {
      const y = 918 + i * 54;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '500 24px sans-serif';
      ctx.fillText(d, 76, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 24px monospace';
      ctx.fillText(t, 640, y);
      ctx.textAlign = 'left';
    });
  } else {
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 720, 1280);

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('21:14', 48, 64);
    ctx.textAlign = 'right';
    ctx.fillText('Wi-Fi · 78%', 672, 64);
    ctx.textAlign = 'left';

    // Album cover graphic
    const coverGrad = ctx.createLinearGradient(80, 150, 640, 710);
    coverGrad.addColorStop(0, '#c06c52');
    coverGrad.addColorStop(0.5, '#6a4c93');
    coverGrad.addColorStop(1, '#1f2937');
    ctx.fillStyle = coverGrad;
    ctx.beginPath();
    ctx.roundRect(76, 150, 568, 568, 44);
    ctx.fill();

    // Minimal geometric rings inside cover
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(360, 434, 160, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(360, 434, 96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 40px sans-serif';
    ctx.fillText('Midnight Tape Vol. 4', 76, 796);
    ctx.fillStyle = '#9aa3b2';
    ctx.font = '500 28px sans-serif';
    ctx.fillText('Analog Sessions · FLAC 24-bit', 76, 844);

    // Progress track
    ctx.fillStyle = '#2d333f';
    ctx.beginPath();
    ctx.roundRect(76, 916, 568, 10, 6);
    ctx.fill();
    ctx.fillStyle = '#a9c7ff';
    ctx.beginPath();
    ctx.roundRect(76, 916, 360, 10, 6);
    ctx.fill();

    ctx.fillStyle = '#9aa3b2';
    ctx.font = '500 22px monospace';
    ctx.fillText('02:34', 76, 964);
    ctx.textAlign = 'right';
    ctx.fillText('04:12', 644, 964);
    ctx.textAlign = 'left';

    // Play circle
    ctx.fillStyle = '#d6e3ff';
    ctx.beginPath();
    ctx.arc(360, 1068, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#001b3e';
    ctx.fillRect(344, 1044, 11, 48);
    ctx.fillRect(365, 1044, 11, 48);
  }

  return canvas.toDataURL('image/png');
}

export function readUploadedImageFile(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      try {
        const img = await loadImageElement(dataUrl);
        resolve({
          dataUrl,
          width: img.naturalWidth || 1200,
          height: img.naturalHeight || 900,
          sizeBytes: file.size,
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}
