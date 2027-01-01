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
import { SpaceNavStore, type SpaceNav } from '../space-nav.store';

/** Entrée de la barre : icône SVG (`icon`) ou PrimeIcons (`pi`). */
interface NavItem {
  icon?: string;
  pi?: string;
  label: string;
  route: string;
  opensSpace?: boolean;
}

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
  private readonly spaceNav = inject(SpaceNavStore);
  /** Super-administrateur ou administrateur d'au moins une école ; sinon gérant d'espace seulement. */
  readonly schoolAdmin = computed(() => this.auth.isSuperAdmin() || this.scope.administeredSchools().length > 0);
  /** Gérant d'espace seulement : ni super-administrateur, ni administrateur d'école. */
  readonly managerOnly = computed(() => !this.schoolAdmin() && this.scope.managedStandardSpaces().length > 0);

  /** Onglets d'un espace : Sous-espaces, Ressources et ses membres. */
  private spaceItems(nav: SpaceNav, withSubspaces: boolean): NavItem[] {
    const base = `/s/spaces/${nav.spaceId}`;
    return [
      ...(withSubspaces ? [{ pi: 'pi pi-sitemap', label: 'Sous-espaces', route: `${base}/subspaces` }] : []),
      { pi: 'pi pi-folder', label: 'Ressources', route: `${base}/resources` },
      { pi: 'pi pi-users', label: nav.membersLabel, route: `${base}/members` },
    ];
  }

  /**
   * Administrateurs d'école et gestionnaires ne voient que ce qui les concerne.
   * Le gérant a une barre à lui, la même sur toutes ses pages : Accueil, les onglets
   * de son espace (le dernier ouvert, sinon le premier qu'il gère), Recherche.
   */
  readonly navGroups = computed<{ label: string; items: NavItem[] }[]>(() => {
    const superAdmin = this.auth.isSuperAdmin();
    const schoolAdmin = this.schoolAdmin();
    const item = (route: string) => this.allNavItems.find((i) => i.route === route)!;

    if (this.managerOnly()) {
      const first = this.scope.managedStandardSpaces()[0];
      const nav = this.spaceNav.last() ?? { spaceId: first.id, title: first.name, membersLabel: 'Membres' };
      return [
        {
          label: 'Navigation',
          items: [item('/s/home'), ...this.spaceItems(nav, true), item('/s/search')],
        },
      ];
    }

    const groups: { label: string; items: NavItem[] }[] = [
      {
        label: 'Navigation',
        items: this.allNavItems.filter(
          (i) => (!i.superAdminOnly || superAdmin) && (!('schoolAdminOnly' in i) || schoolAdmin),
        ),
      },
    ];
    // Un administrateur d'école qui gère aussi un espace ailleurs : ses onglets, le temps de la visite.
    const current = this.spaceNav.current();
    if (current) groups.push({ label: current.title, items: this.spaceItems(current, true) });
    return groups;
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
      this.spaceNav.reset();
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
  /** Barre principale masquée : l'école, les journaux et le compte ont la leur. */
  readonly hideNav = signal(false);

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
    const ownNav =
      /^\/s\/schools\/[^/?#]+/.test(url) ||
      /^\/s\/events(\/aggregate\/[^?#]*)?([?#].*)?$/.test(url) ||
      /^\/s\/account(\/|$|[?#])/.test(url);
    // Sous-espace ouvert par un gérant : pleine largeur, mais la barre principale reste.
    const managerSubspace = /^\/s\/spaces\/[^/?#]+\/subspaces\/[^/?#]+/.test(url);
    this.hideNav.set(ownNav);
    this.flushContent.set(ownNav || managerSubspace);
  }
}
