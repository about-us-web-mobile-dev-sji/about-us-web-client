import { Component, OnInit, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { DashboardFacade } from '../../../application/dashboard.facade';
import { DashboardAlert } from '../../../domain/models/dashboard.model';

interface Tile {
  label: string;
  value: number;
  detail: string;
  link?: string;
}

@Component({
  host: { class: 'flex flex-1' },
  selector: 'app-super-admin-dashboard',
  templateUrl: './super-admin-dashboard.html',
  imports: [ButtonModule, CardModule, MessageModule, SkeletonModule, RouterLink, DatePipe],
})
export class SuperAdminDashboard implements OnInit {
  readonly facade = inject(DashboardFacade);
  /** Six tuiles, comme le tableau de bord chargé (écoles, utilisateurs, espaces, documents, questions, signalements). */
  readonly skeletonTiles = [0, 1, 2, 3, 4, 5];

  readonly tiles = computed<Tile[]>(() => {
    const d = this.facade.dashboard();
    if (!d) return [];
    return [
      {
        label: $localize`:@@dashboard-schools:Écoles`,
        value: d.schools.total,
        detail: $localize`:@@dashboard-schools-detail:${d.schools.active}:active: actives · ${d.schools.blocked}:blocked: bloquées`,
        link: '/s/schools',
      },
      {
        label: $localize`:@@dashboard-users:Utilisateurs`,
        value: d.users.total,
        detail: $localize`:@@dashboard-users-detail:${d.users.active}:active: actifs · ${d.users.suspended}:suspended: suspendus`,
        link: '/s/users',
      },
      {
        label: $localize`:@@dashboard-spaces:Espaces`,
        value: d.spaces.total,
        detail: $localize`:@@dashboard-spaces-detail:${d.spaces.archived}:archived: archivés`,
      },
      {
        label: $localize`:@@dashboard-documents:Documents`,
        value: d.documents.total,
        detail: Object.entries(d.documents.byCategorie)
          .map(([categorie, count]) => `${count} ${categorie}`)
          .join(' · ') || $localize`:@@dashboard-documents-empty:Aucun document`,
      },
      {
        label: $localize`:@@dashboard-questions:Questions (7 jours)`,
        value: d.conversations.questionsLast7Days,
        detail: $localize`:@@dashboard-conversations-detail:${d.conversations.total}:total: conversations au total`,
      },
      {
        label: $localize`:@@dashboard-reported:Réponses signalées`,
        value: d.reportedAnswers.total,
        detail: $localize`:@@dashboard-reported-detail:${d.reportedAnswers.last7Days}:recent: ces 7 derniers jours`,
      },
    ];
  });

  readonly indexing = computed(() => {
    const counts = this.facade.dashboard()?.indexing;
    if (!counts) return null;
    return [
      { label: $localize`:@@dashboard-indexed:Disponibles`, value: counts.indexed },
      { label: $localize`:@@dashboard-pending:En attente`, value: counts.pending },
      { label: $localize`:@@dashboard-processing:En traitement`, value: counts.processing },
      { label: $localize`:@@dashboard-failed:En erreur`, value: counts.failed },
      { label: $localize`:@@dashboard-deleted:Retirés`, value: counts.deleted },
    ];
  });

  ngOnInit(): void {
    void this.facade.load();
  }

  alertText(alert: DashboardAlert): string {
    switch (alert.code) {
      case 'REPORTED_ANSWERS':
        return $localize`:@@dashboard-alert-reported:${alert.count}:count: réponse(s) signalée(s) comme incorrecte(s) cette semaine.`;
      case 'FAILED_INDEXING':
        return $localize`:@@dashboard-alert-failed:${alert.count}:count: document(s) n'ont pas pu être indexés.`;
      case 'BLOCKED_SCHOOLS':
        return $localize`:@@dashboard-alert-blocked:${alert.count}:count: école(s) bloquée(s).`;
      case 'AI_SERVICE_UNREACHABLE':
        return $localize`:@@dashboard-alert-ai:Le service IA ne répond pas : l'état d'indexation est indisponible.`;
    }
  }

  alertSeverity(alert: DashboardAlert): 'warn' | 'error' {
    return alert.code === 'BLOCKED_SCHOOLS' ? 'warn' : 'error';
  }
}
