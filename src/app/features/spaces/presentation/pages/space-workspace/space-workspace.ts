import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '../../../../../core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { MenuItem } from 'primeng/api';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { SpaceFacade } from '../../../application/space.facade';
import { PortalScopeFacade } from '../../../../portal/application/portal-scope.facade';
import type { Space } from '../../../domain/models/space.model';
import { SpaceNavStore } from '../../../../../core/layout/space-nav.store';

/**
 * Un espace et ses onglets (Ressources, Membres), dans une seconde barre latérale.
 *
 * Deux entrées :
 * - depuis l'organigramme d'une école (/s/schools/:schoolId/spaces/:spaceId), pour
 *   son administrateur : la barre se colle à celle de l'école ;
 * - depuis l'onglet « Sous-espaces » d'un gérant (/s/spaces/:rootSpaceId/subspaces/:spaceId) :
 *   même barre d'espace, collée à la barre principale, qui reste sur l'espace géré ;
 * - depuis le portail d'un gérant (/s/spaces/:spaceId) : tout part de l'espace qu'il
 *   gère. Ni l'école ni les espaces au-dessus ne sont affichés ; un onglet
 *   « Sous-espaces » montre l'organigramme à partir de cet espace. C'est son espace
 *   à lui : pas de seconde barre, ses onglets vont dans la barre principale
 *   (SpaceNavStore), qui garde sa couleur et le compte en bas.
 */
@Component({
  selector: 'app-space-workspace',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    BreadcrumbModule,
    SkeletonModule,
    ButtonDirective,
    ButtonIcon,
    ButtonLabel,
  ],
  host: { '[class]': "managerView() ? 'grid gap-4' : 'flex min-h-0 flex-1'" },
  template: `
    @if (managerView()) {
      @if (pathStatus() === 'loading' && crumbs().length === 0) {
        <!-- Fil d'Ariane en attente : maison, puis le nom de l'espace. -->
        <div class="flex h-6 items-center gap-3" aria-hidden="true">
          <p-skeleton size="1rem" />
          <p-skeleton width="9rem" height="0.875rem" />
        </div>
      } @else {
        <p-breadcrumb [home]="crumbHome" [model]="crumbs()" styleClass="bg-transparent! p-0!" />
      }
      @for (id of [spaceId()]; track id) {
        <router-outlet />
      }
    } @else {
    <div class="au-space-layout">
      <aside class="au-subnav au-space-nav" aria-label="Navigation de l'espace">
        @if (back(); as back) {
          <a pButton [routerLink]="back.link" [text]="true" severity="secondary" class="mb-2 self-start">
            <i pButtonIcon class="pi pi-arrow-left"></i>
            <span pButtonLabel>{{ back.label }}</span>
          </a>
        }
        <div class="au-space-id">
          <i class="pi pi-sitemap" aria-hidden="true"></i>
          @if (space(); as current) {
            <span class="au-space-name" [title]="current.name">{{ current.name }}</span>
          } @else if (pathStatus() === 'loading') {
            <p-skeleton width="8rem" height="1rem" aria-hidden="true" />
          } @else {
            <span class="au-space-name">…</span>
          }
        </div>
        <nav class="grid gap-0.5">
          @for (tab of tabs(); track tab.path) {
            <a
              class="au-subnav-tab"
              [routerLink]="tab.path"
              routerLinkActive="is-active"
              ariaCurrentWhenActive="page"
            >
              <i [class]="tab.icon" aria-hidden="true"></i>
              <span>{{ tab.label }}</span>
            </a>
          }
        </nav>
      </aside>
      <section class="au-scroll-thin min-w-0 overflow-y-auto px-[clamp(1rem,3vw,2rem)] py-8">
        <div class="mx-auto grid max-w-[1110px] gap-4">
          @for (id of [spaceId()]; track id) {
            <router-outlet />
          }
        </div>
      </section>
    </div>
    }
  `,
})
export class SpaceWorkspace {
  private readonly route = inject(ActivatedRoute);
  private readonly facade = inject(SpaceFacade);
  private readonly scope = inject(PortalScopeFacade);

  readonly schoolId = toSignal(this.route.paramMap.pipe(map((p) => p.get('schoolId') ?? '')), {
    initialValue: '',
  });
  readonly spaceId = toSignal(this.route.paramMap.pipe(map((p) => p.get('spaceId') ?? '')), {
    initialValue: '',
  });
  /** Espace géré d'où un gérant a ouvert ce sous-espace (/s/spaces/:rootSpaceId/subspaces/:spaceId). */
  readonly rootSpaceId = toSignal(this.route.paramMap.pipe(map((p) => p.get('rootSpaceId') ?? '')), {
    initialValue: '',
  });
  /** Ouvert depuis le portail d'un gérant (/s/spaces/:spaceId), et non depuis un organigramme. */
  readonly managerView = computed(() => !this.schoolId() && !this.rootSpaceId());

  /** L'espace et ses ancêtres, de la racine à lui. */
  private readonly path = signal<Space[]>([]);
  /** État du chargement de l'espace : les onglets qui en dépendent montrent un squelette, puis l'erreur. */
  readonly pathStatus = signal<'loading' | 'ready' | 'error'>('loading');
  readonly space = computed(() => this.path().find((space) => space.id === this.spaceId()) ?? null);
  /** École de l'espace ouvert : connue une fois l'espace chargé quand l'adresse ne la porte pas. */
  readonly spaceSchoolId = computed(() => this.schoolId() || this.space()?.schoolId || '');

  /** Le chemin montré à un gérant commence à l'espace qu'il gère : les ancêtres au-dessus sont retirés. */
  readonly visiblePath = computed(() => {
    const path = this.path();
    const managed = new Set(this.scope.managedSpaces().map((space) => space.id));
    const start = path.findIndex((space) => managed.has(space.id));
    return start > 0 ? path.slice(start) : path;
  });

  readonly crumbHome: MenuItem = {
    icon: 'pi pi-home',
    routerLink: '/s/home',
    ariaLabel: 'Accueil',
  };
  readonly crumbs = computed<MenuItem[]>(() =>
    this.visiblePath().map((space) =>
      space.id === this.spaceId()
        ? { label: space.name }
        : { label: space.name, routerLink: ['/s/spaces', space.id] },
    ),
  );

  /** Retour à l'organigramme d'où l'espace a été ouvert. Le gérant, dans son espace, remonte par le fil d'Ariane. */
  readonly back = computed(() =>
    this.rootSpaceId()
      ? { label: 'Sous-espaces', link: ['/s/spaces', this.rootSpaceId(), 'subspaces'] }
      : { label: 'Organigramme', link: ['/s/schools', this.schoolId()] },
  );

  readonly tabs = computed(() => {
    const manager = this.managerView();
    const base = (
      manager
        ? ['/s/spaces', this.spaceId()]
        : this.rootSpaceId()
          ? ['/s/spaces', this.rootSpaceId(), 'subspaces', this.spaceId()]
          : ['/s/schools', this.schoolId(), 'spaces', this.spaceId()]
    ).join('/');
    return [
      ...(manager
        ? [{ label: 'Sous-espaces', icon: 'pi pi-sitemap', path: `${base}/subspaces` }]
        : []),
      { label: 'Ressources', icon: 'pi pi-folder', path: `${base}/resources` },
      {
        label: this.space()?.memberDesignation?.plural || 'Membres',
        icon: 'pi pi-users',
        path: `${base}/members`,
      },
      // Le gérant invite dans l'école et dans l'espace (pas depuis l'organigramme de l'administrateur).
      ...(this.schoolId() ? [] : [{ label: 'Invitations', icon: 'pi pi-envelope', path: `${base}/invitations` }]),
    ];
  });

  /** Le gérant voit les onglets de son espace dans la barre principale (AdminLayout). */
  private readonly navStore = inject(SpaceNavStore);
  private readonly publishNav = effect(() => {
    if (!this.managerView()) return;
    this.navStore.open({
      spaceId: this.spaceId(),
      title: this.space()?.name ?? 'Mon espace',
      membersLabel: this.space()?.memberDesignation?.plural || 'Membres',
    });
  });
  private readonly clearNav = inject(DestroyRef).onDestroy(() => this.navStore.leave());

  /** Recharge quand on passe d'un espace à un autre (fil d'Ariane, sous-espaces) : le composant est réutilisé. */
  private readonly loadPath = effect(() => {
    const spaceId = this.spaceId();
    if (spaceId) void this.load(spaceId);
  });

  /** Relance le chargement de l'espace courant (bouton « Réessayer »). */
  reload(): void {
    const spaceId = this.spaceId();
    if (spaceId) void this.load(spaceId);
  }

  private async load(spaceId: string): Promise<void> {
    this.pathStatus.set('loading');
    try {
      const path = await this.facade.getPathFromRoot(spaceId);
      if (spaceId !== this.spaceId()) return;
      this.path.set(path);
      this.pathStatus.set('ready');
    } catch {
      if (spaceId !== this.spaceId()) return;
      this.path.set([]);
      this.pathStatus.set('error');
    }
  }
}
