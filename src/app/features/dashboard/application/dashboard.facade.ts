import { Injectable, inject, signal } from '@angular/core';
import { Dashboard } from '../domain/models/dashboard.model';
import { HttpDashboardRepository } from '../infrastructure/repositories/http-dashboard.repository';

@Injectable({ providedIn: 'root' })
export class DashboardFacade {
  private readonly repository = inject(HttpDashboardRepository);

  readonly dashboard = signal<Dashboard | null>(null);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  async load(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);
    try {
      this.dashboard.set(await this.repository.load());
    } catch {
      this.error.set($localize`:@@dashboard-load-error:Impossible de charger le tableau de bord.`);
    } finally {
      this.isLoading.set(false);
    }
  }
}
