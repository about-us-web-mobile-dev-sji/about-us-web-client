import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { SkeletonModule } from 'primeng/skeleton';

/**
 * Organigramme factice pendant le chargement de l'arborescence : un espace racine relié à
 * trois sous-espaces, avec la forme d'un nœud réel (avatar, nom, gérant, menu ⋮).
 * Utilisé par l'organigramme d'une école et par l'onglet « Sous-espaces » d'un gérant.
 */
@Component({
  selector: 'app-org-chart-skeleton',
  imports: [NgTemplateOutlet, SkeletonModule],
  template: `
    <p i18n="@@spaces-loading" class="sr-only" role="status">Chargement de l'organigramme…</p>
    <div class="au-org-skeleton-frame" aria-hidden="true">
      <div class="au-org-skeleton">
        <ng-container *ngTemplateOutlet="node; context: { $implicit: 0 }" />
        <span class="au-org-skeleton-stem"></span>
        <div class="au-org-skeleton-children">
          @for (child of [1, 2, 3]; track child) {
            <div class="au-org-skeleton-child">
              <ng-container *ngTemplateOutlet="node; context: { $implicit: child }" />
            </div>
          }
        </div>
      </div>
    </div>

    <ng-template #node let-index>
      <div class="au-org-skeleton-node">
        <p-skeleton shape="circle" size="2.5rem" />
        <div class="grid min-w-0 flex-1 gap-1.5">
          <p-skeleton [width]="index % 2 ? '65%' : '80%'" height="0.9375rem" />
          <p-skeleton [width]="index % 3 ? '50%' : '60%'" height="0.75rem" />
        </div>
        <p-skeleton shape="circle" size="1.75rem" />
      </div>
    </ng-template>
  `,
})
export class OrgChartSkeleton {}
