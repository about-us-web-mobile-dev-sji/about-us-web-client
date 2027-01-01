import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../core/config/api.config';
import { CorpusSearchQuery, CorpusSearchResult } from '../../domain/models/corpus-search.model';

@Injectable({ providedIn: 'root' })
export class HttpCorpusSearchRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  search(query: CorpusSearchQuery): Promise<CorpusSearchResult> {
    let params = new HttpParams().set('q', query.q).set('limit', query.limit ?? 10);
    if (query.categorie) params = params.set('categorie', query.categorie);
    return firstValueFrom(this.http.get<CorpusSearchResult>(`${this.baseUrl}/search`, { params }));
  }
}
