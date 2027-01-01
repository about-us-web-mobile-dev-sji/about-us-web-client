import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { AuthFacade } from '../../../application/auth.facade';
import { LogoutButton } from '../../components/logout-button/logout-button';
import { PortalScopeFacade } from '../../../../portal/application/portal-scope.facade';

/**
 * Page d'un compte connecté qui n'a pas accès à la zone demandée. Le portail web est
 * réservé au super-administrateur, aux administrateurs d'école et aux gérants d'espace :
 * les autres membres utilisent l'application mobile. On peut s'y déconnecter pour
 * changer de compte.
 */
@Component({
  selector: 'app-forbidden-page',
  imports: [RouterLink, ButtonDirective, ButtonIcon, ButtonLabel, LogoutButton],
  host: { class: 'grid min-h-dvh place-items-center p-6' },
  template: `
    <section
      class="grid w-full max-w-lg gap-5 rounded-2xl border border-surface bg-surface-0 p-8 shadow-sm dark:bg-surface-900"
      aria-labelledby="forbidden-title"
    >
      <span
        class="grid size-12 place-items-center rounded-full bg-surface-100 text-xl text-muted-color dark:bg-surface-800"
        aria-hidden="true"
      >
        <i class="pi pi-lock"></i>
      </span>
      <div class="grid gap-2">
        <h1 id="forbidden-title" class="m-0 text-2xl font-semibold" i18n="@@forbidden-title">
          Vous n’avez pas accès à cette zone
        </h1>
        @if (auth.user(); as user) {
          <p class="m-0 text-sm text-muted-color" i18n="@@forbidden-account">
            Connecté en tant que {{ user.email }}.
          </p>
        }
      </div>
      @if (hasPortal()) {
        <p class="m-0" i18n="@@forbidden-portal">
          Votre compte ne dispose pas des droits nécessaires pour ouvrir cette page.
        </p>
      } @else {
        <p class="m-0" i18n="@@forbidden-mobile">
          Cet espace web est réservé aux administrateurs et aux gérants d’espace. Pour consulter les
          contenus de votre école, utilisez l’application About Us sur votre téléphone.
        </p>
      }
      <p class="m-0 text-sm text-muted-color" i18n="@@forbidden-contact">
        Si vous pensez qu’il s’agit d’une erreur, contactez l’administrateur de votre école.
      </p>
      <div class="flex flex-wrap items-center gap-3">
        @if (hasPortal()) {
          <a pButton routerLink="/s/home">
            <i pButtonIcon class="pi pi-home"></i>
            <span pButtonLabel i18n="@@forbidden-home">Retour à l’accueil</span>
          </a>
        }
        <app-logout-button />
      </div>
    </section>
  `,
})
export class ForbiddenPage implements OnInit {
  readonly auth = inject(AuthFacade);
  private readonly scope = inject(PortalScopeFacade);
  /** Le compte a accès au portail, mais pas à cette page (ex. page du super-administrateur). */
  readonly hasPortal = computed(() => this.auth.isSuperAdmin() || this.scope.hasScope());

  async ngOnInit(): Promise<void> {
    await this.auth.initialize();
    const user = this.auth.user();
    if (user && !this.auth.isSuperAdmin()) void this.scope.load(user.id);
  }
}
