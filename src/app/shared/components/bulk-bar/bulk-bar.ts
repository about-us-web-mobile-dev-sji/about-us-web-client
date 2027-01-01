import { Component, computed, input, output } from '@angular/core';
import type { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';

/**
 * Actions groupées d'un tableau : un bouton « plus » dans la ligne des titres (colonne
 * des actions) ouvre un menu déroulant. Il n'est actif que si des lignes sont cochées.
 */
@Component({
  selector: 'app-bulk-menu',
  imports: [ButtonModule, MenuModule],
  template: `
    <p-button
      icon="pi pi-ellipsis-v"
      severity="secondary"
      [text]="true"
      [rounded]="true"
      [disabled]="count() === 0"
      [loading]="busy()"
      [ariaLabel]="count() ? 'Actions sur ' + count() + ' élément(s) sélectionné(s)' : 'Cochez des lignes pour les actions groupées'"
      [title]="count() ? 'Actions sur la sélection' : 'Cochez des lignes pour les actions groupées'"
      (onClick)="menu.toggle($event)"
    />
    <p-menu #menu [model]="model()" [popup]="true" appendTo="body" />
  `,
})
export class BulkMenu {
  readonly count = input.required<number>();
  readonly busy = input(false);
  /** Les actions, chacune avec son nombre d'éléments concernés dans le libellé. */
  readonly items = input.required<MenuItem[]>();
  readonly clear = output<void>();

  readonly model = computed<MenuItem[]>(() => [
    {
      label: `${this.count()} sélectionné${this.count() > 1 ? 's' : ''}`,
      items: [
        ...this.items().map((item) => ({ ...item, disabled: item.disabled || this.busy() })),
        { separator: true },
        { label: 'Désélectionner', icon: 'pi pi-times-circle', command: () => this.clear.emit() },
      ],
    },
  ]);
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
export async function runBulk<T>(
  items: T[],
  action: (item: T) => Promise<unknown>,
): Promise<BulkResult<T>> {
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
export function bulkSummary(
  result: BulkResult<unknown>,
  noun: (n: number) => string,
  verb: string,
): string {
  const ok = result.done.length;
  const ko = result.failed.length;
  const main = `${ok} ${noun(ok)} ${verb}${ok > 1 ? 's' : ''}`;
  return ko ? `${main}, ${ko} échec${ko > 1 ? 's' : ''}` : main;
}
