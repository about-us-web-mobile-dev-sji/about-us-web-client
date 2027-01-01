import { Injectable, inject, signal } from '@angular/core';
import { CorpusSearchQuery, CorpusSearchResult } from '../domain/models/corpus-search.model';
import { HttpCorpusSearchRepository } from '../infrastructure/repositories/http-corpus-search.repository';

/** Recherche directe dans le corpus, indépendante du chat (§4.4). */
@Injectable({ providedIn: 'root' })
export class CorpusSearchFacade {
  private readonly repository = inject(HttpCorpusSearchRepository);
  private lastRequest = 0;

  readonly result = signal<CorpusSearchResult | null>(null);
  readonly isLoading = signal(false);
  readonly failed = signal(false);

  async search(query: CorpusSearchQuery): Promise<void> {
    const request = ++this.lastRequest;
    if (!query.q.trim()) {
      this.result.set(null);
      this.failed.set(false);
      return;
    }
    this.isLoading.set(true);
    this.failed.set(false);
    try {
      const result = await this.repository.search({ ...query, q: query.q.trim() });
      // Une frappe plus récente a relancé la recherche : ce résultat est périmé.
      if (request === this.lastRequest) this.result.set(result);
    } catch {
      if (request === this.lastRequest) this.failed.set(true);
    } finally {
      if (request === this.lastRequest) this.isLoading.set(false);
    }
  }
}
