import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../core/config/api.config';
import { MediaVersions, ReplaceMediaCommand } from '../../domain/models/media-version.model';
import type { ImportFromUrlCommand, ImportLocalCommand, MediaItem } from '../../domain/models/media.model';

/** Médiathèque d'un espace : liste, import et actions sur un document. */
@Injectable({ providedIn: 'root' })
export class HttpMediaRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  async list(espaceId: string, search?: string): Promise<MediaItem[]> {
    let params = new HttpParams().set('espaceId', espaceId);
    if (search) params = params.set('search', search);
    const result = await firstValueFrom(this.http.get<{ items?: MediaItem[] }>(`${this.baseUrl}/mediatheque`, { params }));
    return result.items ?? [];
  }

  async importFromUrl(command: ImportFromUrlCommand): Promise<void> {
    await firstValueFrom(this.http.post(`${this.baseUrl}/mediatheque/import-url`, command));
  }

  async importLocal(command: ImportLocalCommand): Promise<void> {
    await firstValueFrom(this.http.post(`${this.baseUrl}/mediatheque/import-local`, command));
  }

  versions(id: string): Promise<MediaVersions> {
    return firstValueFrom(this.http.get<MediaVersions>(`${this.baseUrl}/mediatheque/${encodeURIComponent(id)}/versions`));
  }

  replace(id: string, command: ReplaceMediaCommand): Promise<{ version: string; previousVersion: string }> {
    return firstValueFrom(
      this.http.post<{ version: string; previousVersion: string }>(
        `${this.baseUrl}/mediatheque/${encodeURIComponent(id)}/replace`,
        command,
      ),
    );
  }

  delete(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/mediatheque/${encodeURIComponent(id)}`));
  }
}
