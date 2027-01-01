import { Component, inject } from '@angular/core';
import { SchoolSpacesChart } from '../../components/school-spaces-chart/school-spaces-chart';
import { SpaceWorkspace } from '../space-workspace/space-workspace';

/** Onglet « Sous-espaces » d'un gérant : l'organigramme part de son espace, sans rien au-dessus. */
@Component({
  selector: 'app-space-subspaces-page',
  imports: [SchoolSpacesChart],
  template: `
    @if (workspace.spaceSchoolId(); as schoolId) {
      <app-school-spaces-chart
        [schoolId]="schoolId"
        [schoolName]="workspace.space()?.name ?? ''"
        [rootSpaceId]="workspace.spaceId()"
      />
    }
  `,
})
export class SpaceSubspacesPage {
  readonly workspace = inject(SpaceWorkspace);
}
