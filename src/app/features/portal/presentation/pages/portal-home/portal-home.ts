import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { AuthFacade } from '../../../../auth';
import { SuperAdminDashboard } from '../../../../dashboard/presentation/pages/super-admin-dashboard/super-admin-dashboard';
import { PortalScopeFacade } from '../../../application/portal-scope.facade';

/** Accueil du portail : tableau de bord pour le super-administrateur, périmètre délégué sinon. */
@Component({
  selector: 'app-portal-home',
  host: { class: 'flex flex-1' },
  imports: [SuperAdminDashboard, TagModule, RouterLink],
  template: `
    @if (auth.isSuperAdmin()) {
      <app-super-admin-dashboard />
    } @else {
      <div class="au-page w-full">
        <header class="au-page-head">
          <div>
            @if (scope.administeredSchools().length > 0) {
              <h1 i18n="@@portal-home-title" class="au-page-title">Mon périmètre</h1>
              <p i18n="@@portal-home-description" class="m-0 mt-1 text-sm text-muted-color">
                Les écoles que vous administrez et les espaces que vous gérez.
              </p>
            } @else {
              <!-- Gérant d'espace : ni école ni arborescence au-dessus, seulement ses espaces. -->
              <h1 i18n="@@portal-home-manager-title" class="au-page-title">Mes espaces</h1>
              <p i18n="@@portal-home-manager-description" class="m-0 mt-1 text-sm text-muted-color">
                Les espaces que vous gérez, avec leurs sous-espaces, leurs ressources et leurs membres.
              </p>
            }
          </div>
        </header>

        @if (scope.administeredSchools().length > 0) {
          <section class="grid gap-3" aria-labelledby="portal-schools">
            <h2 id="portal-schools" i18n="@@portal-home-schools" class="m-0 text-base font-semibold">Écoles administrées</h2>
            <ul class="au-school-grid" aria-labelledby="portal-schools">
              @for (space of scope.administeredSchools(); track space.id) {
                <li>
                  <a class="au-school-card" [routerLink]="['/s/schools', space.schoolId]" [attr.aria-label]="'Ouvrir ' + space.name">
                    <div class="au-school-card-top">
                      <span class="au-school-logo is-initial" aria-hidden="true">{{ space.name.charAt(0).toUpperCase() }}</span>
                      <p-tag i18n-value="@@portal-home-admin-tag" value="Administrateur" severity="secondary" />
                    </div>
                    <div class="min-w-0">
                      <h3 class="au-school-name">{{ space.name }}</h3>
                      <p i18n="@@portal-home-school-hint" class="au-school-site">Espaces, membres et invitations</p>
                    </div>
                  </a>
                </li>
              }
            </ul>
          </section>
        }

        @if (scope.managedStandardSpaces().length > 0) {
          <section class="grid gap-3" aria-labelledby="portal-spaces">
            <h2 id="portal-spaces" i18n="@@portal-home-spaces" class="m-0 text-base font-semibold">Espaces gérés</h2>
            <ul class="au-school-grid" aria-labelledby="portal-spaces">
              @for (space of scope.managedStandardSpaces(); track space.id) {
                <li>
                  <a class="au-school-card" [routerLink]="['/s/spaces', space.id]" [attr.aria-label]="'Ouvrir ' + space.name">
                    <div class="au-school-card-top">
                      <span class="au-school-logo is-initial" aria-hidden="true"><i class="pi pi-sitemap"></i></span>
                      <p-tag i18n-value="@@portal-home-manager-tag" value="Gestionnaire" severity="secondary" />
                    </div>
                    <div class="min-w-0">
                      <h3 class="au-school-name">{{ space.name }}</h3>
                      <p class="au-school-site">{{ space.description || 'Sous-espaces, ressources et membres' }}</p>
                    </div>
                  </a>
                </li>
              }
            </ul>
          </section>
        }
      </div>
    }
  `,
})
export class PortalHome implements OnInit {
  readonly auth = inject(AuthFacade);
  readonly scope = inject(PortalScopeFacade);

  private readonly router = inject(Router);

  /** Un gérant d'un seul espace, sans école administrée, arrive directement dans son espace. */
  async ngOnInit(): Promise<void> {
    const user = this.auth.user();
    if (!user || this.auth.isSuperAdmin()) return;
    await this.scope.load(user.id);
    const spaces = this.scope.managedSpaces();
    if (spaces.length === 1 && spaces[0].kind !== 'SCHOOL_ROOT') {
      await this.router.navigate(['/s/spaces', spaces[0].id], { replaceUrl: true });
    }
  }
}
