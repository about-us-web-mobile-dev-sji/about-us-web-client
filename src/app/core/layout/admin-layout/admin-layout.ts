import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '../../rxjs-interop';
import { filter } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SidebarModule } from 'primeng/sidebar';
import { AvatarModule } from 'primeng/avatar';
import { Sidebar } from '@primeicons/angular/sidebar';
import { PIcon } from '@primeicons/angular/p-icon';
import { MenuItem } from 'primeng/api';
import { MenuModule } from 'primeng/menu';
import { FormsModule } from '@angular/forms';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ThemeService, type ThemeMode } from '../../theme/theme.service';
import { AuthFacade } from '../../../features/auth';
import { LOGIN_PATH } from '../../../features/auth/application/auth-navigation';
import { NotifyService } from '../../notifications/notify.service';
import { PortalScopeFacade } from '../../../features/portal/application/portal-scope.facade';
import { SpaceNavStore } from '../space-nav.store';

@Component({
  selector: 'app-admin-layout',
  imports: [
    SidebarModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    AvatarModule,
    Sidebar,
    PIcon,
    MenuModule,
    FormsModule,
    SelectButtonModule,
  ],
  templateUrl: './admin-layout.html',
  host: { class: 'au-layout' },
})
export class AdminLayout {
  readonly auth = inject(AuthFacade);
  private readonly allNavItems = [
    { icon: 'home', label: 'Accueil', route: '/s/home', superAdminOnly: false },
    { icon: 'users', label: 'Utilisateurs', route: '/s/users', superAdminOnly: true },
    // Un gérant d'espace sans école administrée n'y a pas accès : il reste dans son espace.
    { icon: 'building', label: 'Écoles', route: '/s/schools', superAdminOnly: false, schoolAdminOnly: true },
    { icon: 'search', label: 'Recherche', route: '/s/search', superAdminOnly: false },
    { icon: 'flag', label: 'Réponses signalées', route: '/s/reports', superAdminOnly: true },
    // Ouvre un espace à part (sa propre barre latérale) : signalé par un chevron en fin de ligne.
    { icon: 'list', label: 'Logs', route: '/s/events', opensSpace: true, superAdminOnly: true },
  ];
  private readonly scope = inject(PortalScopeFacade);
  /** Onglets de l'espace ouvert par un gérant, affichés dans cette barre. */
  readonly spaceNav = inject(SpaceNavStore).nav;
  /** Super-administrateur ou administrateur d'au moins une école ; sinon gérant d'espace seulement. */
  readonly schoolAdmin = computed(() => this.auth.isSuperAdmin() || this.scope.administeredSchools().length > 0);
  /** Administrateurs d'école et gestionnaires ne voient que ce qui les concerne. */
  readonly navGroups = computed(() => {
    const superAdmin = this.auth.isSuperAdmin();
    const schoolAdmin = this.schoolAdmin();
    return [
      {
        label: 'Navigation',
        items: this.allNavItems.filter(
          (item) => (!item.superAdminOnly || superAdmin) && (!('schoolAdminOnly' in item) || schoolAdmin),
        ),
      },
    ];
  });
  readonly initials = computed(
    () =>
      this.auth
        .userName()
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join('')
        .toUpperCase() || 'A',
  );
  readonly sidebarOpen = signal(true);

  // ---------- Menu du profil (barre du haut) ----------
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  readonly profileMenuOpen = signal(false);
  readonly profileItems: MenuItem[] = [
    { label: 'Profil', icon: 'pi pi-user', routerLink: '/s/account/profile' },
    { label: 'Sécurité', icon: 'pi pi-shield', routerLink: '/s/account/security' },
  ];
  readonly theme = inject(ThemeService);
  readonly themeOptions: { label: string; value: ThemeMode }[] = [
    { label: 'Clair', value: 'light' },
    { label: 'Sombre', value: 'dark' },
    { label: 'Système', value: 'system' },
  ];

  async logout(): Promise<void> {
    try {
      await this.auth.logout();
    } catch (error) {
      this.notify.fromError(error, 'Déconnexion impossible');
      return;
    }
    await this.router.navigateByUrl(LOGIN_PATH, { replaceUrl: true });
  }

  /**
   * Espace d'une école, journaux d'événements et paramètres du compte : leur propre barre latérale (avec un bouton retour)
   * remplace la navigation principale, et le contenu occupe toute la largeur. L'espace d'un gérant (/s/spaces/…)
   * garde la barre principale : ses onglets y sont ajoutés (SpaceNavStore).
   */
  readonly flushContent = signal(false);

  constructor() {
    const router = inject(Router);
    this.syncWithUrl(router.url);
    router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((event) => this.syncWithUrl(event.urlAfterRedirects));
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  /** La navigation principale garde l'état choisi par l'utilisateur ; seul le contenu passe en pleine largeur. */
  private syncWithUrl(url: string): void {
    this.flushContent.set(
      /^\/s\/schools\/[^/?#]+/.test(url) ||
        /^\/s\/events(\/aggregate\/[^?#]*)?([?#].*)?$/.test(url) ||
        /^\/s\/account(\/|$|[?#])/.test(url),
    );
  }
}
