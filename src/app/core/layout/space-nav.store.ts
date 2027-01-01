import { Injectable, signal } from '@angular/core';

/** L'espace ouvert par un gérant, tel que la barre latérale principale en a besoin. */
export interface SpaceNav {
  spaceId: string;
  title: string;
  /** Désignation des membres de l'espace (« Élèves »…), « Membres » par défaut. */
  membersLabel: string;
}

/**
 * Espace ouvert par un gérant. La barre latérale principale s'en sert pour ses onglets
 * (Sous-espaces, Ressources, Membres) : le gérant garde la même barre que les autres
 * rôles (couleur, compte en bas), sur toutes ses pages.
 */
@Injectable({ providedIn: 'root' })
export class SpaceNavStore {
  /** L'espace affiché en ce moment, null hors d'un espace. */
  readonly current = signal<SpaceNav | null>(null);
  /** Le dernier espace ouvert : les onglets y mènent depuis l'accueil et la recherche. */
  readonly last = signal<SpaceNav | null>(null);

  open(nav: SpaceNav): void {
    this.current.set(nav);
    this.last.set(nav);
  }

  leave(): void {
    this.current.set(null);
  }

  reset(): void {
    this.current.set(null);
    this.last.set(null);
  }
}
