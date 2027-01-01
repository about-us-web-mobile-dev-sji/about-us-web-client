import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';

/**
 * Barre des actions groupées, au-dessus d'un tableau dont des lignes sont cochées.
 * Les boutons d'action sont projetés dans la barre ; « Désélectionner » vide la sélection.
 */
@Component({
  selector: 'app-bulk-bar',
  imports: [ButtonModule],
  template: `
    @if (count() > 0) {
      <div class="au-bulk-bar" role="toolbar" [attr.aria-label]="'Actions sur ' + count() + ' élément(s) sélectionné(s)'">
        <span class="au-bulk-count" aria-live="polite">
          {{ count() }} sélectionné{{ count() > 1 ? 's' : '' }}
        </span>
        <div class="au-bulk-actions">
          <ng-content />
        </div>
        <p-button label="Désélectionner" severity="secondary" [text]="true" size="small" [disabled]="busy()" (onClick)="clear.emit()" />
      </div>
    }
  `,
})
export class BulkBar {
  readonly count = input.required<number>();
  readonly busy = input(false);
  readonly clear = output<void>();
}

/** Résultat d'une action groupée : ce qui a réussi, ce qui a échoué. */
export interface BulkResult<T> {
  done: T[];
  failed: T[];
}

/**
 * Applique une action à chaque élément, l'un après l'autre (pas de rafale sur l'API),
 * et rapporte ceux qui ont échoué au lieu de s'arrêter au premier.
 */
export async function runBulk<T>(items: T[], action: (item: T) => Promise<unknown>): Promise<BulkResult<T>> {
  const done: T[] = [];
  const failed: T[] = [];
  for (const item of items) {
    try {
      await action(item);
      done.push(item);
    } catch {
      failed.push(item);
    }
  }
  return { done, failed };
}

/** Texte de notification d'une action groupée, par exemple « 3 invitations annulées, 1 échec ». */
export function bulkSummary(result: BulkResult<unknown>, noun: (n: number) => string, verb: string): string {
  const ok = result.done.length;
  const ko = result.failed.length;
  const main = `${ok} ${noun(ok)} ${verb}${ok > 1 ? 's' : ''}`;
  return ko ? `${main}, ${ko} échec${ko > 1 ? 's' : ''}` : main;
}
