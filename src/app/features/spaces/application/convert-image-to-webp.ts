/** Convertit une image (jpeg/png/gif/…) en fichier WebP via le canvas du navigateur. */
export async function convertImageToWebp(
  source: Blob,
  fileName = 'image.webp',
  quality = 0.82,
): Promise<File> {
  const name = toWebpFileName(fileName);

  if (source.type === 'image/webp') {
    return source instanceof File
      ? source
      : new File([source], name, { type: 'image/webp' });
  }

  const bitmap = await createImageBitmap(source);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas non disponible pour la conversion WebP');
    }
    ctx.drawImage(bitmap, 0, 0);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error('Conversion WebP impossible dans ce navigateur')),
        'image/webp',
        quality,
      );
    });

    return new File([blob], name, { type: 'image/webp' });
  } finally {
    bitmap.close();
  }
}

function toWebpFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '').trim() || 'image';
  return `${base}.webp`;
}

const AS_IS_TYPES = new Set(['image/heic', 'image/heif']);

/**
 * Prépare une photo avant l'envoi : JPEG et PNG sont convertis en WebP (plus légers)
 * quand le navigateur sait le faire ; les photos HEIC / HEIF (iPhone), que les
 * navigateurs ne décodent pas, partent telles quelles, comme toute image qu'on ne
 * peut pas convertir. Le serveur accepte JPEG, PNG, HEIC, HEIF et WebP (§4.1).
 */
export async function preparePhoto(file: File): Promise<File> {
  const type = photoType(file);
  if (AS_IS_TYPES.has(type)) return type === file.type ? file : new File([file], file.name, { type });
  try {
    return await convertImageToWebp(file, file.name);
  } catch {
    return file;
  }
}

/** Certains navigateurs ne donnent pas de type aux fichiers HEIC : on le déduit de l'extension. */
function photoType(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  return ext === 'heic' ? 'image/heic' : ext === 'heif' ? 'image/heif' : '';
}
