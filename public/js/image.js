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
