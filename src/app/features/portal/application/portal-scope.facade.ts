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
  private generation = 0;

  readonly managedSpaces = signal<ManagedSpace[]>([]);
  readonly loaded = signal(false);
  /** Le gérant de la racine d'une école n'en est pas l'administrateur : il a l'interface de gérant. */
  private readonly isAdministered = (s: ManagedSpace) => s.administered ?? s.kind === 'SCHOOL_ROOT';
  readonly administeredSchools = computed(() => this.managedSpaces().filter((s) => this.isAdministered(s)));
  readonly managedStandardSpaces = computed(() => this.managedSpaces().filter((s) => !this.isAdministered(s)));
  readonly hasScope = computed(() => this.managedSpaces().length > 0);

  /**
   * Charge le périmètre de l'utilisateur ; recharge quand un autre utilisateur se connecte
   * ou quand `force` est demandé (ex. après une invitation d'administrateur acceptée).
   * Seule la dernière demande écrit le résultat ; un échec garde le périmètre connu et
   * permet de réessayer au prochain appel.
   */
  load(userId: string, force = false): Promise<void> {
    if (this.loading && !force && this.loadedFor === userId) return this.loading;
    const generation = ++this.generation;
    const sameUser = this.loadedFor === userId;
    this.loadedFor = userId;
    const request = this.repository
      .managedSpaces()
      .then((spaces) => {
        if (generation === this.generation) this.managedSpaces.set(spaces);
      })
      .catch(() => {
        if (generation !== this.generation) return;
        if (!sameUser) this.managedSpaces.set([]);
        this.loading = null;
      })
      .finally(() => {
        if (generation === this.generation) this.loaded.set(true);
      });
    this.loading = request;
    return request;
  }

  reset(): void {
    this.generation++;
    this.loading = null;
    this.loadedFor = null;
    this.loaded.set(false);
    this.managedSpaces.set([]);
  }
}
