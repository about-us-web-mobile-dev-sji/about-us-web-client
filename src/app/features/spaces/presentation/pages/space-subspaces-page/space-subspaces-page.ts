import { Component, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { OrgChartSkeleton } from '../../components/org-chart-skeleton/org-chart-skeleton';
import { SchoolSpacesChart } from '../../components/school-spaces-chart/school-spaces-chart';
import { SpaceWorkspace } from '../space-workspace/space-workspace';

/** Onglet « Sous-espaces » d'un gérant : l'organigramme part de son espace, sans rien au-dessus. */
@Component({
  selector: 'app-space-subspaces-page',
  imports: [ButtonModule, CardModule, MessageModule, OrgChartSkeleton, SkeletonModule, SchoolSpacesChart],
  template: `
    @if (workspace.spaceSchoolId(); as schoolId) {
      <app-school-spaces-chart
        [schoolId]="schoolId"
        [schoolName]="workspace.space()?.name ?? ''"
        [rootSpaceId]="workspace.spaceId()"
      />
    } @else if (workspace.pathStatus() === 'error') {
      <p-message severity="error" icon="pi pi-exclamation-circle">
        <div class="flex flex-wrap items-center gap-3">
          <span>Impossible de charger cet espace.</span>
          <p-button label="Réessayer" severity="secondary" [outlined]="true" size="small" (onClick)="workspace.reload()" />
        </div>
      </p-message>
    } @else {
      <!-- L'école de l'espace n'est pas encore connue : l'organigramme attend, sa place est déjà tenue. -->
      <section class="grid gap-5">
        <div>
          <h3 class="m-0 text-xl font-semibold">Organisation des espaces</h3>
          <p class="m-0 mt-0.5 text-sm text-muted-color">
            Créez des sous-espaces sous n'importe quel nœud et assignez éventuellement un administrateur.
          </p>
        </div>
        <div class="au-chart-layout">
          <p-card class="au-flush au-chart-card">
            <app-org-chart-skeleton />
          </p-card>
          <div class="au-chart-rail" aria-hidden="true">
            @for (button of [0, 1, 2, 3, 4]; track button) {
              <p-skeleton [size]="button === 1 ? '1.25rem' : '2rem'" [shape]="button === 1 ? 'rectangle' : 'circle'" class="my-1" />
            }
          </div>
        </div>
      </section>
    }
  `,
})
export class SpaceSubspacesPage {
  readonly workspace = inject(SpaceWorkspace);
}
