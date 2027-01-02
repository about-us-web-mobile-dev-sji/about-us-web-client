import { Component, input } from '@angular/core';
import { SkeletonModule } from 'primeng/skeleton';

/**
 * Forme d'une cellule de squelette, calquée sur ce que la vraie cellule affichera :
 * - `check` : case à cocher de sélection ;
 * - `user` / `user-sm` : avatar rond + nom (+ e-mail pour `user`), comme `app-user-chip` ;
 * - `icon-text` : pastille ronde + libellé (e-mail d'une invitation) ;
 * - `text` / `text-long` / `text-2` : libellé court, long, ou sur deux lignes ;
 * - `tag` : pastille de statut (`p-tag`) ;
 * - `num` : date, taille ou version (chiffres, largeur fixe) ;
 * - `mono` : identifiant en police à chasse fixe (journaux) ;
 * - `action` : bouton ⋮ de la ligne.
 */
export type SkeletonCell =
  | 'check'
  | 'user'
  | 'user-sm'
  | 'icon-text'
  | 'text'
  | 'text-long'
  | 'text-2'
  | 'tag'
  | 'num'
  | 'mono'
  | 'action';

/**
 * Ligne de tableau factice, à placer dans le `#emptymessage` d'un `p-table` pendant le premier
 * chargement : les colonnes gardent leur place et leur forme, rien ne saute quand les données arrivent.
 * Les largeurs varient d'une ligne à l'autre (`row`) pour ressembler à de vraies données.
 * Avec `label`, la ligne annonce aussi le chargement aux lecteurs d'écran (à mettre sur la première).
 */
@Component({
  selector: 'tr[appSkeletonRow]',
  imports: [SkeletonModule],
  host: { '[attr.aria-hidden]': 'label() ? null : "true"' },
  template: `
    @for (cell of cells(); track $index; let col = $index) {
      <td [class]="cell === 'check' ? 'au-col-check' : cell === 'action' ? 'au-col-actions' : ''">
        @if (col === 0 && label()) {
          <span class="sr-only" role="status">{{ label() }}</span>
        }
        <div aria-hidden="true">
          @switch (cell) {
            @case ('check') {
              <p-skeleton size="1.25rem" borderRadius="6px" />
            }
            @case ('user') {
              <div class="flex items-center gap-2.5">
                <p-skeleton shape="circle" size="2.25rem" />
                <div class="grid gap-1.5">
                  <p-skeleton [width]="width(col, 7, 11)" height="0.875rem" />
                  <p-skeleton [width]="width(col + 1, 9, 13)" height="0.75rem" />
                </div>
              </div>
            }
            @case ('user-sm') {
              <div class="flex items-center gap-2">
                <p-skeleton shape="circle" size="1.75rem" />
                <p-skeleton [width]="width(col, 5, 8)" height="0.875rem" />
              </div>
            }
            @case ('icon-text') {
              <div class="flex items-center gap-3">
                <p-skeleton shape="circle" size="2.25rem" />
                <p-skeleton [width]="width(col, 10, 15)" height="0.875rem" />
              </div>
            }
            @case ('text') {
              <p-skeleton [width]="width(col, 5, 9)" height="0.875rem" />
            }
            @case ('text-long') {
              <p-skeleton [width]="width(col, 12, 20)" height="0.875rem" />
            }
            @case ('text-2') {
              <div class="grid gap-1.5">
                <p-skeleton [width]="width(col, 12, 18)" height="0.875rem" />
                <p-skeleton [width]="width(col + 2, 6, 11)" height="0.875rem" />
              </div>
            }
            @case ('tag') {
              <p-skeleton [width]="width(col, 4.5, 6.5)" height="1.5rem" borderRadius="999px" />
            }
            @case ('num') {
              <p-skeleton width="5.5rem" height="0.875rem" />
            }
            @case ('mono') {
              <p-skeleton [width]="width(col, 6, 10)" height="0.8125rem" borderRadius="4px" />
            }
            @case ('action') {
              <div class="flex justify-end"><p-skeleton shape="circle" size="2rem" /></div>
            }
          }
        </div>
      </td>
    }
  `,
})
export class SkeletonRow {
  /** Forme de chaque colonne, dans l'ordre de l'en-tête. */
  readonly cells = input.required<SkeletonCell[]>();
  /** Rang de la ligne : fait varier les largeurs. */
  readonly row = input(0);
  /** Texte annoncé aux lecteurs d'écran (une seule ligne du tableau le porte). */
  readonly label = input<string | null>(null);

  /** Largeur pseudo-aléatoire mais stable entre `min` et `max` (en rem). */
  width(col: number, min: number, max: number): string {
    const steps = [0, 0.55, 0.2, 0.85, 0.4, 1, 0.7];
    const ratio = steps[(this.row() * 3 + col * 2) % steps.length];
    return `${Math.round((min + (max - min) * ratio) * 4) / 4}rem`;
  }
}

/** Nombre de lignes factices d'un tableau en premier chargement. */
export const SKELETON_ROWS = [0, 1, 2, 3, 4, 5] as const;
