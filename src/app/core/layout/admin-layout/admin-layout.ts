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
  /** Page active décidée sur l'adresse (routerLinkActive ne distingue pas un onglet de ses voisins). */
  match?: RegExp;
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
    // L'administrateur d'une école a directement ses onglets (Espaces, Membres…) : pas de liste d'écoles.
    { icon: 'building', label: 'Écoles', route: '/s/schools', superAdminOnly: true },
    { icon: 'search', label: 'Recherche', route: '/s/search', superAdminOnly: false },
    { icon: 'flag', label: 'Réponses signalées', route: '/s/reports', superAdminOnly: true },
    // Ouvre un espace à part (sa propre barre latérale) : signalé par un chevron en fin de ligne.
    { icon: 'list', label: 'Logs', route: '/s/events', opensSpace: true, superAdminOnly: true },
  ];
  private readonly scope = inject(PortalScopeFacade);
  private readonly spaceNav = inject(SpaceNavStore);
  /** Super-administrateur ou administrateur d'au moins une école ; sinon gérant d'espace seulement. */
  readonly schoolAdmin = computed(() => this.auth.isSuperAdmin() || this.scope.administeredSchools().length > 0);
  /** Administrateur d'école, sans être super-administrateur. */
  readonly schoolAdminOnly = computed(() => !this.auth.isSuperAdmin() && this.scope.administeredSchools().length > 0);
  /** Gérant d'espace seulement : ni super-administrateur, ni administrateur d'école. */
  readonly managerOnly = computed(() => !this.schoolAdmin() && this.scope.managedStandardSpaces().length > 0);

  /** Onglets d'un espace : Sous-espaces, Ressources et ses membres. */
  private spaceItems(nav: SpaceNav, withSubspaces: boolean): NavItem[] {
    const base = `/s/spaces/${nav.spaceId}`;
    return [
      ...(withSubspaces ? [{ pi: 'pi pi-sitemap', label: 'Sous-espaces', route: `${base}/subspaces` }] : []),
      { pi: 'pi pi-folder', label: 'Ressources', route: `${base}/resources` },
      { pi: 'pi pi-users', label: nav.membersLabel, route: `${base}/members` },
      // L'invité rejoint l'école puis cet espace.
      { pi: 'pi pi-envelope', label: 'Invitations', route: `${base}/invitations` },
    ];
  }

  /** L'école administrée affichée : celle de l'adresse, sinon la première (en pratique il n'y en a qu'une). */
  private readonly adminSchoolId = computed(() => {
    const schools = this.scope.administeredSchools().map((space) => space.schoolId);
    const inUrl = /^\/s\/schools\/([^/?#]+)/.exec(this.url())?.[1];
    return inUrl && schools.includes(inUrl) ? inUrl : (schools[0] ?? null);
  });

  /** Onglets de l'école pour son administrateur : Espaces, Membres, Invitations, Paramètres. */
  private schoolItems(schoolId: string): NavItem[] {
    const base = `/s/schools/${schoolId}`;
    const sub = (path: string) => new RegExp(`^${base}/${path}(/|$|[?#])`);
    return [
      // Actif sur l'organigramme et sur un espace ouvert depuis lui, pas sur les autres onglets.
      { pi: 'pi pi-sitemap', label: 'Espaces', route: base, match: new RegExp(`^${base}(/spaces(/.*)?)?([?#].*)?$`) },
      { pi: 'pi pi-users', label: 'Membres', route: `${base}/members`, match: sub('members') },
      { pi: 'pi pi-envelope', label: 'Invitations', route: `${base}/invitations`, match: sub('invitations') },
      { pi: 'pi pi-cog', label: 'Paramètres', route: `${base}/settings`, match: sub('settings') },
    ];
  }

  /** True quand l'entrée correspond à la page affichée. */
  isActive(item: NavItem, routerActive: boolean): boolean {
    return item.match ? item.match.test(this.url()) : routerActive;
  }

  /**
   * Administrateurs d'école et gestionnaires ne voient que ce qui les concerne.
   * L'administrateur d'école a une barre à lui : Accueil, les onglets de son école, Recherche.
   * Le gérant a une barre à lui, la même sur toutes ses pages : Accueil, les onglets
   * de son espace (le dernier ouvert, sinon le premier qu'il gère), Recherche.
   */
  readonly navGroups = computed<{ label: string; items: NavItem[] }[]>(() => {
    const superAdmin = this.auth.isSuperAdmin();
    const schoolAdmin = this.schoolAdmin();
    const item = (route: string) => this.allNavItems.find((i) => i.route === route)!;

    const schoolId = this.adminSchoolId();
    if (this.schoolAdminOnly() && schoolId) {
      const groups = [
        { label: 'Navigation', items: [item('/s/home'), ...this.schoolItems(schoolId), item('/s/search')] },
      ];
      // Il gère aussi un espace dans une autre école : ses onglets, le temps de la visite.
      const current = this.spaceNav.current();
      if (current) groups.push({ label: current.title, items: this.spaceItems(current, true) });
      return groups;
    }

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
  /** Adresse affichée, sans le préfixe de langue. */
  readonly url = signal('');
  /**
   * Barre principale masquée : l'école (pour le super-administrateur, qui a son sélecteur
   * d'écoles), les journaux et le compte ont la leur. L'administrateur d'une école garde
   * la barre principale : ses onglets y sont.
   */
  readonly hideNav = computed(() => {
    const url = this.url();
    return (
      (/^\/s\/schools\/[^/?#]+/.test(url) && !this.schoolAdminOnly()) ||
      /^\/s\/events(\/aggregate\/[^?#]*)?([?#].*)?$/.test(url) ||
      /^\/s\/account(\/|$|[?#])/.test(url)
    );
  });
  /** Pleine largeur : pages à barre propre, et espace ouvert avec sa barre d'espace à côté de la principale. */
  readonly flushContent = computed(() => {
    const url = this.url();
    return (
      this.hideNav() ||
      /^\/s\/spaces\/[^/?#]+\/subspaces\/[^/?#]+/.test(url) ||
      /^\/s\/schools\/[^/?#]+\/spaces\/[^/?#]+/.test(url)
    );
  });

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

  private syncWithUrl(url: string): void {
    this.url.set(url);
  }

}
