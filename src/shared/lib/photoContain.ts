/**
 * Геометрия `background-size: contain` в области padding-box (как у `#mainPhotoDisplay` с padding 0).
 * Размеры контейнера — clientWidth/clientHeight, не border-box из getBoundingClientRect().
 */

export type ContainBox = {
  offsetX: number;
  offsetY: number;
  bgW: number;
  bgH: number;
};

/** Вписанный прямоугольник изображения внутри контейнера (логические пиксели). */
export function getContainBox(
  containerW: number,
  containerH: number,
  imgW: number,
  imgH: number,
): ContainBox {
  const imgRatio = imgW / imgH;
  const containerRatio = containerW / containerH;
  let bgW: number;
  let bgH: number;
  if (containerRatio > imgRatio) {
    bgH = containerH;
    bgW = bgH * imgRatio;
  } else {
    bgW = containerW;
    bgH = bgW / imgRatio;
  }
  const offsetX = (containerW - bgW) / 2;
  const offsetY = (containerH - bgH) / 2;
  return { offsetX, offsetY, bgW, bgH };
}

/** Область, в которой браузер рисует background (padding-box при padding 0). */
export function getPaddingBoxSize(el: HTMLElement): { width: number; height: number } {
  return { width: el.clientWidth, height: el.clientHeight };
}

export type ContentCrop = {
  offsetX: number;
  offsetY: number;
  contentW: number;
  contentH: number;
};

/** Растровый PNG только области contain (без dom-to-image), единый масштаб с координатами модулей. */
export async function dataUrlToContainPng(
  imageDataUrl: string,
  containerW: number,
  containerH: number,
): Promise<{ dataUrl: string; crop: ContentCrop }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('failed to load image for export'));
    i.src = imageDataUrl;
  });
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw === 0 || ih === 0) {
    throw new Error('empty image');
  }
  const { offsetX, offsetY, bgW, bgH } = getContainBox(containerW, containerH, iw, ih);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bgW));
  canvas.height = Math.max(1, Math.round(bgH));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('no canvas context');
  }
  ctx.drawImage(img, 0, 0, iw, ih, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    crop: { offsetX, offsetY, contentW: bgW, contentH: bgH },
  };
}
