import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../core/config/api.config';
import { MediaVersions, ReplaceMediaCommand } from '../../domain/models/media-version.model';

/** Actions sur un document existant de la médiathèque. */
@Injectable({ providedIn: 'root' })
export class HttpMediaRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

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
