import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PortalScopeFacade } from './portal-scope.facade';
import { HttpPortalScopeRepository } from '../infrastructure/repositories/http-portal-scope.repository';
import type { ManagedSpace } from '../domain/models/managed-space.model';

const space = (id: string) => ({ id, kind: 'SCHOOL_ROOT' }) as unknown as ManagedSpace;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createFacade(managedSpaces: () => Promise<ManagedSpace[]>) {
  TestBed.configureTestingModule({
    providers: [{ provide: HttpPortalScopeRepository, useValue: { managedSpaces: vi.fn(managedSpaces) } }],
  });
  return TestBed.inject(PortalScopeFacade);
}

describe('PortalScopeFacade', () => {
  it('garde la réponse de la dernière demande, même si une ancienne arrive après', async () => {
    const first = deferred<ManagedSpace[]>();
    const second = deferred<ManagedSpace[]>();
    const calls = [first, second];
    const facade = createFacade(() => calls.shift()!.promise);

    const before = facade.load('u1');
    const after = facade.load('u1', true); // invitation d'administrateur acceptée entre-temps
    second.resolve([space('ecole-b')]);
    await after;
    first.resolve([]);
    await before;

    expect(facade.managedSpaces().map((s) => s.id)).toEqual(['ecole-b']);
  });

  it('un échec garde le périmètre connu et laisse réessayer', async () => {
    const responses: Array<() => Promise<ManagedSpace[]>> = [
      async () => [space('ecole-a')],
      async () => {
        throw new Error('503');
      },
      async () => [space('ecole-a'), space('ecole-b')],
    ];
    const facade = createFacade(() => responses.shift()!());

    await facade.load('u1');
    await facade.load('u1', true);
    expect(facade.managedSpaces().map((s) => s.id)).toEqual(['ecole-a']);

    await facade.load('u1'); // pas forcé : réessaie quand même après l'échec
    expect(facade.managedSpaces().map((s) => s.id)).toEqual(['ecole-a', 'ecole-b']);
  });
});
