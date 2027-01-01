import { Injectable, inject, signal } from '@angular/core';
import { ReportedAnswer } from '../domain/models/reported-answer.model';
import { HttpReportedAnswersRepository } from '../infrastructure/repositories/http-reported-answers.repository';

@Injectable({ providedIn: 'root' })
export class ReportedAnswersFacade {
  private readonly repository = inject(HttpReportedAnswersRepository);

  readonly items = signal<ReportedAnswer[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly limit = signal(20);
  readonly isLoading = signal(false);
  readonly failed = signal(false);

  async load(page = this.page()): Promise<void> {
    this.isLoading.set(true);
    this.failed.set(false);
    try {
      const result = await this.repository.list(page, this.limit());
      this.items.set(result.items);
      this.total.set(result.total);
      this.page.set(result.page);
    } catch {
      this.failed.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }
}
