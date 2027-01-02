import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { PaginatorModule, type PaginatorState } from 'primeng/paginator';
import { TableModule } from 'primeng/table';
import { SKELETON_ROWS, SkeletonRow } from '../../../../../shared/components/skeleton/skeleton-row';
import { TagModule } from 'primeng/tag';
import { AppModal } from '../../../../../shared/components/modal/modal';
import { UserChip } from '../../../../../shared/components/user-chip/user-chip';
import { ReportedAnswersFacade } from '../../../application/reported-answers.facade';
import { ReportedAnswer } from '../../../domain/models/reported-answer.model';

/**
 * Suivi des conversations (cahier des charges §4.5) : les réponses que les utilisateurs
 * ont signalées comme incorrectes, avec la question, la réponse et ses sources.
 */
@Component({
  selector: 'app-reported-answers-page',
  imports: [ButtonModule, CardModule, MessageModule, PaginatorModule, SkeletonRow, TableModule, TagModule, AppModal, UserChip, DatePipe],
  templateUrl: './reported-answers-page.html',
})
export class ReportedAnswersPage implements OnInit {
  readonly facade = inject(ReportedAnswersFacade);
  readonly skeletonRows = SKELETON_ROWS;
  readonly selected = signal<ReportedAnswer | null>(null);
  readonly detailOpen = signal(false);

  ngOnInit(): void {
    void this.facade.load(1);
  }

  open(item: ReportedAnswer): void {
    this.selected.set(item);
    this.detailOpen.set(true);
  }

  onPage(event: PaginatorState): void {
    void this.facade.load((event.page ?? 0) + 1);
  }
}
