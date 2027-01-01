import { Injectable, inject } from '@angular/core';
import { MediaVersions, ReplaceMediaCommand } from '../domain/models/media-version.model';
import type { InheritedMedia, MediaCategorie, MediaItem } from '../domain/models/media.model';
import { HttpMediaRepository } from '../infrastructure/repositories/http-media.repository';
import { HttpSpaceRepository } from '../infrastructure/repositories/http-space.repository';
import { convertImageToWebp } from './convert-image-to-webp';

/** Médiathèque d'un espace : liste, documents hérités, import, versions, suppression. */
@Injectable({ providedIn: 'root' })
export class MediaFacade {
  private readonly repository = inject(HttpMediaRepository);
  private readonly spaces = inject(HttpSpaceRepository);

  list(espaceId: string, search?: string): Promise<MediaItem[]> {
    return this.repository.list(espaceId, search?.trim() || undefined);
  }

  /**
   * Documents des espaces parents, du plus proche au plus lointain : un membre
   * lit le contenu de tous ses espaces parents. Un parent illisible (archivé,
   * par exemple) est simplement omis.
   */
  async listInherited(espaceId: string, search?: string): Promise<InheritedMedia[]> {
    const ancestors = (await this.spaces.getPathToRoot(espaceId))
      .filter((space) => space.id !== espaceId)
      .sort((a, b) => b.depth - a.depth);
    const lists = await Promise.allSettled(ancestors.map((space) => this.list(space.id, search)));
    return ancestors
      .map((space, index) => {
        const result = lists[index]!;
        return {
          spaceId: space.id,
          spaceName: space.name,
          items: result.status === 'fulfilled' ? result.value : [],
        };
      })
      .filter((group) => group.items.length > 0);
  }

  /** Ajoute un fichier local ; une photo est convertie en WebP avant l'envoi. */
  async addLocal(espaceId: string, nom: string, categorie: MediaCategorie, file: File): Promise<void> {
    const upload = categorie === 'photo' ? await convertImageToWebp(file, file.name) : file;
    await this.repository.importLocal({
      nom,
      categorie,
      fileName: upload.name,
      mimeType: upload.type || 'application/octet-stream',
      contentBase64: await readAsBase64(upload),
      espaceId,
    });
  }

  /**
   * Importe depuis une URL. Une photo est téléchargée par le navigateur pour
   * être convertie en WebP ; les autres fichiers sont téléchargés par l'API.
   */
  async addFromUrl(espaceId: string, nom: string, categorie: MediaCategorie, sourceUrl: string): Promise<void> {
    if (categorie === 'photo') {
      await this.addLocal(espaceId, nom, categorie, await fetchRemoteImage(sourceUrl));
      return;
    }
    await this.repository.importFromUrl({ nom, categorie, sourceUrl, espaceId });
  }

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

async function fetchRemoteImage(sourceUrl: string): Promise<File> {
  let response: Response;
  try {
    response = await fetch(sourceUrl, { mode: 'cors', redirect: 'follow' });
  } catch {
    throw new Error("Impossible de télécharger l'image (CORS). Importez-la depuis un dossier local.");
  }
  if (!response.ok) {
    throw new Error(`Téléchargement impossible (HTTP ${response.status})`);
  }
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error("L'URL ne pointe pas vers une image");
  }
  const pathName = new URL(sourceUrl).pathname.split('/').pop() || 'image';
  return new File([blob], pathName, { type: blob.type });
}
