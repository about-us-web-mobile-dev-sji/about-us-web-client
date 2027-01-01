import { Injectable, signal } from '@angular/core';

export interface SpaceNavItem {
  /** Classe PrimeIcons, par exemple `pi pi-folder`. */
  icon: string;
  label: string;
  route: string;
}

export interface SpaceNav {
  title: string;
  items: SpaceNavItem[];
}

/**
 * Onglets de l'espace qu'un gérant a ouvert. L'espace publie ses onglets ici, et la
 * barre latérale principale les affiche dans un groupe à part, sous la navigation :
 * le gérant garde la même barre que les autres rôles (couleur, compte en bas).
 */
@Injectable({ providedIn: 'root' })
export class SpaceNavStore {
  readonly nav = signal<SpaceNav | null>(null);
}
