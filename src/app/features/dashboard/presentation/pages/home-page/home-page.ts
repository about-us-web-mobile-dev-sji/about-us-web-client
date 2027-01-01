import { Component, OnInit, inject } from '@angular/core';
import { PortalScopeFacade } from '../../../../portal/application/portal-scope.facade';
import { RouterLink } from '@angular/router';
import { AuthFacade, LogoutButton, SessionsPanel } from '../../../../auth';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, LogoutButton, SessionsPanel],
  template: `
    <section class="mx-auto max-w-3xl p-8">
      <header class="mb-4 flex items-center justify-between gap-4">
        <h1 class="text-3xl font-semibold">Bienvenue, {{ auth.userName() }}</h1>
        <app-logout-button />
      </header>
      <p class="mb-6">Vous êtes connecté à votre espace About Us.</p>
      @if (auth.isSuperAdmin() || scope.hasScope()) {
        <a routerLink="/s/home" class="text-blue-700 underline">Accéder à l’administration</a>
      }
      <app-sessions-panel />
    </section>
  `,
})
export class HomePage implements OnInit {
  readonly auth = inject(AuthFacade);
  readonly scope = inject(PortalScopeFacade);

  ngOnInit(): void {
    const user = this.auth.user();
    if (user && !this.auth.isSuperAdmin()) void this.scope.load(user.id);
  }
}
