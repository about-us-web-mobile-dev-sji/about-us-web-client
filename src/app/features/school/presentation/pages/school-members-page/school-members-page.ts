import { AuthFacade } from '../../../../auth';
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '../../../../../core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { ConfirmationService, MenuItem } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { NotifyService } from '../../../../../core/notifications/notify.service';
import { BulkMenu, bulkSummary, runBulk, type BulkResult } from '../../../../../shared/components/bulk-bar/bulk-bar';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PaginatorModule, type PaginatorState } from 'primeng/paginator';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { SKELETON_ROWS, SkeletonRow } from '../../../../../shared/components/skeleton/skeleton-row';
import { errorCodeOf } from '../../../../../core/errors/app-error';
import { errorMessage } from '../../../../../core/i18n/error-messages';
import { UserChip } from '../../../../../shared/components/user-chip/user-chip';
import { SchoolFacade } from '../../../application/school.facade';
import { SchoolMembershipFacade } from '../../../application/school-membership.facade';
import { SchoolMemberRole, type MemberPage, type SchoolMember } from '../../../domain/models/school-membership.model';
import { InviteMemberDialog } from '../../components/invite-member-dialog/invite-member-dialog';

type RoleFilter = 'ALL' | SchoolMemberRole;

/** Onglet « Membres » d'une école : liste paginée des membres, puis invitation d'un nouveau membre. */
@Component({
  selector: 'app-school-members-page',
  imports: [
    DatePipe,
    FormsModule,
    BreadcrumbModule,
    ButtonModule,
    CardModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    MessageModule,
    PaginatorModule,
    SelectButtonModule,
    TableModule,
    SkeletonModule,
    SkeletonRow,
    TagModule,
    UserChip,
    InviteMemberDialog,
    BulkMenu,
    ConfirmDialogModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './school-members-page.html',
})
export class SchoolMembersPage implements OnInit {
  private readonly platformAdmin = inject(AuthFacade).isSuperAdmin;
  private readonly facade = inject(SchoolFacade);
  private readonly membershipFacade = inject(SchoolMembershipFacade);
  readonly schoolId = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('schoolId') ?? '')), {
    initialValue: '',
  });
  readonly crumbHome: MenuItem = { icon: 'pi pi-home', routerLink: '/s/home', ariaLabel: 'Accueil' };
  readonly crumbs = computed<MenuItem[]>(() => [
    // La liste des écoles n'existe que pour le super-administrateur.
    ...(this.platformAdmin() ? [{ label: 'Écoles', routerLink: '/s/schools' }] : []),
    { label: this.schoolName(), routerLink: ['/s/schools', this.schoolId()] },
    { label: 'Membres' },
  ]);
  readonly schoolName = () => this.facade.schools().find((s) => s.id === this.schoolId())?.name ?? 'École';

  readonly filters: { label: string; value: RoleFilter }[] = [
    { label: 'Tous', value: 'ALL' },
    { label: 'Administrateurs', value: SchoolMemberRole.ADMIN },
    { label: 'Membres', value: SchoolMemberRole.MEMBER },
  ];

  readonly inviteOpen = signal(false);
  readonly role = signal<RoleFilter>('ALL');
  readonly search = signal('');
  readonly page = signal(1);
  readonly limit = signal(20);
  readonly skeletonRows = SKELETON_ROWS;
  readonly result = signal<MemberPage | null>(null);
  readonly isLoading = signal(false);
  readonly loadError = signal<string | null>(null);

  readonly members = computed(() => this.result()?.items ?? []);
  readonly total = computed(() => this.result()?.total ?? 0);
  /** La vue réduite (simple membre) ne renvoie ni statut ni date d'ajout. */
  readonly fullView = computed(() => this.members().some((member) => member.status !== null));

  // ---------- Actions groupées (administrateur de l'école) ----------
  private readonly notify = inject(NotifyService);
  private readonly confirmation = inject(ConfirmationService);
  readonly selected = signal<SchoolMember[]>([]);
  readonly bulkBusy = signal(false);
  /** L'administrateur ne se gère pas ainsi (remplacement dans les Paramètres) ; un membre révoqué est définitif. */
  selectable(member: SchoolMember): boolean {
    return member.role !== SchoolMemberRole.ADMIN && member.status !== 'REVOKED';
  }
  /** « Tout sélectionner » ne coche que les lignes gérables. */
  readonly rowSelectable = (event: { data: SchoolMember }) => this.selectable(event.data);
  private readonly eligible = computed(() => this.selected().filter((m) => this.selectable(m)));
  readonly toSuspend = computed(() => this.eligible().filter((m) => m.status === 'ACTIVE'));
  readonly toReinstate = computed(() => this.eligible().filter((m) => m.status === 'SUSPENDED'));
  readonly toRevoke = computed(() => this.eligible());
  readonly bulkItems = computed<MenuItem[]>(() => [
    { label: `Suspendre (${this.toSuspend().length})`, icon: 'pi pi-pause', disabled: !this.toSuspend().length, command: () => void this.bulkSuspend() },
    { label: `Lever la suspension (${this.toReinstate().length})`, icon: 'pi pi-play', disabled: !this.toReinstate().length, command: () => void this.bulkReinstate() },
    { separator: true },
    { label: `Retirer de l'école (${this.toRevoke().length})`, icon: 'pi pi-user-minus', styleClass: 'au-menu-danger', disabled: !this.toRevoke().length, command: () => this.confirmBulkRevoke() },
  ]);

  async bulkSuspend(): Promise<void> {
    await this.runMemberBulk(this.toSuspend(), (m) => this.membershipFacade.suspendMember(this.schoolId(), m.user.id), 'suspendu');
  }

  async bulkReinstate(): Promise<void> {
    await this.runMemberBulk(this.toReinstate(), (m) => this.membershipFacade.cancelMemberSuspension(this.schoolId(), m.user.id), 'réactivé');
  }

  confirmBulkRevoke(): void {
    const items = this.toRevoke();
    if (!items.length) return;
    this.confirmation.confirm({
      header: `Retirer ${items.length} membre${items.length > 1 ? 's' : ''} de l'école ?`,
      message: "Ils perdent l'accès à l'école et à tous ses espaces. Un membre retiré ne peut pas être invité de nouveau.",
      icon: 'pi pi-user-minus',
      acceptLabel: 'Retirer',
      rejectLabel: 'Annuler',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () => void this.runMemberBulk(items, (m) => this.membershipFacade.revokeMember(this.schoolId(), m.user.id), 'retiré'),
    });
  }

  private async runMemberBulk(items: SchoolMember[], action: (m: SchoolMember) => Promise<unknown>, verb: string): Promise<void> {
    if (!items.length) return;
    this.bulkBusy.set(true);
    const result: BulkResult<SchoolMember> = await runBulk(items, action);
    this.bulkBusy.set(false);
    const text = bulkSummary(result, (n) => (n > 1 ? 'membres' : 'membre'), verb);
    if (result.failed.length) this.notify.warn('Action groupée terminée', text);
    else this.notify.success('Action groupée terminée', text);
    this.selected.set([]);
    await this.load();
  }

  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private requestId = 0;

  ngOnInit(): void {
    void this.load();
  }

  selectRole(value: RoleFilter | null): void {
    this.role.set(value ?? 'ALL');
    this.page.set(1);
    void this.load();
  }

  /** Recherche par nom ou e-mail, lancée 300 ms après la dernière frappe. */
  onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      void this.load();
    }, 300);
  }

  changePage(event: PaginatorState): void {
    this.page.set((event.page ?? 0) + 1);
    if (event.rows) this.limit.set(event.rows);
    void this.load();
  }

  async load(): Promise<void> {
    const schoolId = this.schoolId();
    if (!schoolId) return;
    const request = ++this.requestId;
    this.selected.set([]);
    this.isLoading.set(true);
    this.loadError.set(null);
    try {
      const role = this.role();
      const page = await this.membershipFacade.listMembers(schoolId, {
        role: role === 'ALL' ? undefined : role,
        search: this.search() || undefined,
        page: this.page(),
        limit: this.limit(),
      });
      // Une réponse plus ancienne (frappe rapide) ne doit pas écraser la dernière.
      if (request === this.requestId) this.result.set(page);
    } catch (error) {
      if (request === this.requestId) this.loadError.set(errorMessage(errorCodeOf(error)));
    } finally {
      if (request === this.requestId) this.isLoading.set(false);
    }
  }

  statusLabel(status: string | null): string {
    switch (status) {
      case 'ACTIVE':
        return 'Actif';
      case 'SUSPENDED':
        return 'Suspendu';
      case 'INACTIVE':
        return 'Inactif';
      case 'REVOKED':
        return 'Révoqué';
      default:
        return '—';
    }
  }

  statusSeverity(status: string | null): 'success' | 'warn' | 'secondary' | 'danger' {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'SUSPENDED':
        return 'warn';
      case 'REVOKED':
        return 'danger';
      default:
        return 'secondary';
    }
  }
}
