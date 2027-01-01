import { Injectable, computed, inject, signal } from '@angular/core';
import { ManagedSpace } from '../domain/models/managed-space.model';
import { HttpPortalScopeRepository } from '../infrastructure/repositories/http-portal-scope.repository';

/**
 * Ce que l'utilisateur administre (cahier des charges §4.5) : les écoles dont il est
 * administrateur et les espaces dont il est gestionnaire. Chargé une fois par session.
 */
@Injectable({ providedIn: 'root' })
export class PortalScopeFacade {
  private readonly repository = inject(HttpPortalScopeRepository);
  private loading: Promise<void> | null = null;
  private loadedFor: string | null = null;

  readonly managedSpaces = signal<ManagedSpace[]>([]);
  readonly loaded = signal(false);
  readonly administeredSchools = computed(() => this.managedSpaces().filter((s) => s.kind === 'SCHOOL_ROOT'));
  readonly managedStandardSpaces = computed(() => this.managedSpaces().filter((s) => s.kind !== 'SCHOOL_ROOT'));
  readonly hasScope = computed(() => this.managedSpaces().length > 0);

  /** Charge le périmètre de l'utilisateur ; recharge quand un autre utilisateur se connecte. */
  load(userId: string, force = false): Promise<void> {
    if (this.loading && !force && this.loadedFor === userId) return this.loading;
    this.loadedFor = userId;
    this.loading = this.repository
      .managedSpaces()
      .then((spaces) => this.managedSpaces.set(spaces))
      .catch(() => this.managedSpaces.set([]))
      .finally(() => this.loaded.set(true));
    return this.loading;
  }

  reset(): void {
    this.loading = null;
    this.loadedFor = null;
    this.loaded.set(false);
    this.managedSpaces.set([]);
  }
}
