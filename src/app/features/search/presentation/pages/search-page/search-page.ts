import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { SkeletonRow } from '../../../../../shared/components/skeleton/skeleton-row';
import { TagModule } from 'primeng/tag';
import { CorpusSearchFacade } from '../../../application/corpus-search.facade';
import { DocumentHit } from '../../../domain/models/corpus-search.model';

type CategorieFilter = DocumentHit['categorie'] | null;

const CATEGORIE_LABELS: Record<DocumentHit['categorie'], string> = {
  pdf: 'PDF',
  document: 'Document',
  photo: 'Photo',
};

/**
 * Recherche directe (cahier des charges §4.4) : retrouver un document par son nom et un
 * passage par mots-clés et similarité, dans les espaces que l'utilisateur peut lire.
 */
@Component({
  selector: 'app-search-page',
  imports: [
    ButtonModule,
    CardModule,
    DatePipe,
    FormsModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    MessageModule,
    SelectButtonModule,
    SkeletonModule,
    SkeletonRow,
    TableModule,
    TagModule,
  ],
  templateUrl: './search-page.html',
})
export class SearchPage {
  readonly facade = inject(CorpusSearchFacade);
  readonly query = signal('');
  categorie: CategorieFilter = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly filters: { label: string; value: CategorieFilter }[] = [
    { label: 'Tous', value: null },
    { label: 'PDF', value: 'pdf' },
    { label: 'Documents', value: 'document' },
    { label: 'Photos', value: 'photo' },
  ];

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  onQuery(value: string): void {
    this.query.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), 300);
  }

  run(): void {
    clearTimeout(this.timer);
    void this.facade.search({ q: this.query(), categorie: this.categorie });
  }

  categorieLabel(categorie: DocumentHit['categorie']): string {
    return CATEGORIE_LABELS[categorie] ?? 'Document';
  }
}
