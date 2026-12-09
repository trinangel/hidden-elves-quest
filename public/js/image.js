import { createIllustratedSnapshot } from './illustrations.js';

export { createIllustratedSnapshot };

function loadImageFromBlob(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = url;
  });
}

export async function compressImageFile(
  file,
  { maxDimension = 800, quality = 0.72, maxChars = 240000 } = {}
) {
  const img = await loadImageFromBlob(file);
  const srcWidth = img.naturalWidth || img.width || 800;
  const srcHeight = img.naturalHeight || img.height || 600;

  let targetWidth = srcWidth;
  let targetHeight = srcHeight;

  if (srcWidth > maxDimension || srcHeight > maxDimension) {
    if (srcWidth >= srcHeight) {
      targetWidth = maxDimension;
      targetHeight = Math.max(1, Math.round((srcHeight * maxDimension) / srcWidth));
    } else {
      targetHeight = maxDimension;
      targetWidth = Math.max(1, Math.round((srcWidth * maxDimension) / srcHeight));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');

  // Fill warm white behind transparent PNGs before exporting JPEG
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  if (dataUrl.length > maxChars) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.54);
  }
  if (dataUrl.length > maxChars) {
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = Math.max(1, Math.round(targetWidth * 0.75));
    smallCanvas.height = Math.max(1, Math.round(targetHeight * 0.75));
    const sCtx = smallCanvas.getContext('2d');
    sCtx.fillStyle = '#FFFDF8';
    sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
    sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
    dataUrl = smallCanvas.toDataURL('image/jpeg', 0.52);
  }

  return dataUrl;
}

export function isMobileCameraDevice(
  nav = typeof navigator !== 'undefined' ? navigator : null
) {
  if (!nav) return false;
  const ua = String(nav.userAgent || '');
  if (nav.userAgentData?.mobile === true) return true;
  if (/Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile/i.test(ua)) return true;
  // iPadOS 13+ requests desktop site as Macintosh with multi-touch
  if (/Macintosh/i.test(ua) && Number(nav.maxTouchPoints) > 1) return true;
  // Non-desktop OS with touch support (excludes Windows/Mac/ChromeOS/Linux laptops where capture opens a file dialog)
  if (
    !/Windows NT|Macintosh|CrOS|X11;\s*Linux/i.test(ua) &&
    Number(nav.maxTouchPoints) > 0
  ) {
    return true;
  }
  return false;
}

export function captureVideoFrameDataUrl(
  videoEl,
  { maxDimension = 800, quality = 0.78, maxChars = 240000 } = {}
) {
  const srcWidth = Number(videoEl?.videoWidth) || 640;
  const srcHeight = Number(videoEl?.videoHeight) || 480;

  // Center-crop to 4:3 to match the live webcam preview & postcard frame 1:1
  const targetAspect = 4 / 3;
  const srcAspect = srcWidth / srcHeight;
  let cropW = srcWidth;
  let cropH = srcHeight;
  let cropX = 0;
  let cropY = 0;

  if (srcAspect > targetAspect) {
    cropW = Math.round(srcHeight * targetAspect);
    cropX = Math.round((srcWidth - cropW) / 2);
  } else if (srcAspect < targetAspect) {
    cropH = Math.round(srcWidth / targetAspect);
    cropY = Math.round((srcHeight - cropH) / 2);
  }

  let outWidth = cropW;
  let outHeight = cropH;
  if (outWidth > maxDimension || outHeight > maxDimension) {
    outWidth = maxDimension;
    outHeight = Math.max(1, Math.round(maxDimension / targetAspect));
  }

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, outWidth, outHeight);
  ctx.drawImage(videoEl, cropX, cropY, cropW, cropH, 0, 0, outWidth, outHeight);

  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  if (dataUrl.length > maxChars) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.56);
  }
  if (dataUrl.length > maxChars) {
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = Math.max(1, Math.round(outWidth * 0.75));
    smallCanvas.height = Math.max(1, Math.round(outHeight * 0.75));
    const sCtx = smallCanvas.getContext('2d');
    sCtx.fillStyle = '#FFFDF8';
    sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
    sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
    dataUrl = smallCanvas.toDataURL('image/jpeg', 0.52);
  }

  return dataUrl;
}
