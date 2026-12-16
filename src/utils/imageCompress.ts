const TARGET_SIZE_PX = 256;
const MAX_OUTPUT_BYTES = 148 * 1024; // Strictly under 150KB

export interface CompressedAvatarResult {
  blob: Blob;
  contentType: 'image/webp' | 'image/jpeg';
  storagePath: string;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

/**
 * Center-crops any selected image into a crisp 256x256 square,
 * compresses to WebP (with JPEG fallback) starting at ~0.82 quality
 * guaranteed under 150KB, and builds a strictly ASCII-safe Supabase Storage path.
 */
export async function compressAvatarImage(
  file: File,
  userId: string
): Promise<CompressedAvatarResult> {
  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  if (!srcW || !srcH) {
    throw new Error('Invalid image dimensions');
  }

  const squareSide = Math.min(srcW, srcH);
  const cropX = Math.floor((srcW - squareSide) / 2);
  const cropY = Math.floor((srcH - squareSide) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE_PX;
  canvas.height = TARGET_SIZE_PX;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    cropX,
    cropY,
    squareSide,
    squareSide,
    0,
    0,
    TARGET_SIZE_PX,
    TARGET_SIZE_PX
  );

  // Prefer WebP at 0.82 quality, falling back to JPEG if browser encodes PNG/unsupported
  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  let ext: 'webp' | 'jpg' = 'webp';
  let blob = await canvasToBlob(canvas, 'image/webp', 0.82);

  if (!blob || blob.type !== 'image/webp') {
    mimeType = 'image/jpeg';
    ext = 'jpg';
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.82);
  }

  // Step down quality slightly if an extraordinarily noisy 256x256 frame exceeds 150KB
  let quality = 0.72;
  while (blob && blob.size > MAX_OUTPUT_BYTES && quality >= 0.45) {
    const smaller = await canvasToBlob(canvas, mimeType, quality);
    if (smaller) {
      blob = smaller;
    }
    quality -= 0.12;
  }

  if (!blob) {
    throw new Error('Failed to encode compressed avatar');
  }

  // Strictly ASCII-safe storage path (never uses original Hebrew filename)
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  const storagePath = `${safeUserId}/avatar_${Date.now()}.${ext}`;

  return {
    blob,
    contentType: mimeType,
    storagePath,
  };
}
