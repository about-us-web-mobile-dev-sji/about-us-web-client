import { Injectable, inject } from '@angular/core';
import { MediaVersions, ReplaceMediaCommand } from '../domain/models/media-version.model';
import { HttpMediaRepository } from '../infrastructure/repositories/http-media.repository';
import { convertImageToWebp } from './convert-image-to-webp';

/** Versions, remplacement et suppression d'un document d'espace. */
@Injectable({ providedIn: 'root' })
export class MediaFacade {
  private readonly repository = inject(HttpMediaRepository);

  versions(id: string): Promise<MediaVersions> {
    return this.repository.versions(id);
  }

  /** Dépose une nouvelle version du fichier ; une photo est convertie en WebP comme à l'import. */
  async replace(
    id: string,
    categorie: ReplaceMediaCommand['categorie'],
    file: File,
  ): Promise<{ version: string; previousVersion: string }> {
    const upload = categorie === 'photo' ? await convertImageToWebp(file, file.name) : file;
    return this.repository.replace(id, {
      categorie,
      fileName: upload.name,
      mimeType: upload.type || 'application/octet-stream',
      contentBase64: await readAsBase64(upload),
    });
  }

  delete(id: string): Promise<void> {
    return this.repository.delete(id);
  }
}

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      resolve(result.includes(',') ? result.split(',')[1]! : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Lecture du fichier impossible'));
    reader.readAsDataURL(file);
  });
}
