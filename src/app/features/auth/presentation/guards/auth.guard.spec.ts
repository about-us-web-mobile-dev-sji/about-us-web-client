import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from '../../../../app.routes';
import { AuthFacade } from '../../application/auth.facade';
import { DashboardFacade } from '../../../dashboard/application/dashboard.facade';
import { PortalScopeFacade } from '../../../portal/application/portal-scope.facade';
import type { AuthenticatedUser } from '../../domain/models/authenticated-user.model';

const user: AuthenticatedUser = {
  id: '1',
  email: 'user@example.com',
  firstName: null,
  lastName: null,
  globalRole: 'USER',
};

describe('Protected application routes', () => {
  const currentUser = signal<AuthenticatedUser | null>(null);
  const initialize = vi.fn<() => Promise<void>>();
  const managedSpaces = signal<{ id: string; schoolId: string; name: string; kind: string }[]>([]);

  beforeEach(() => {
    currentUser.set(null);
    managedSpaces.set([]);
    initialize.mockReset().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        // The dashboard page is rendered by /s/home; its data is not under test here.
        {
          provide: DashboardFacade,
          useValue: { dashboard: signal(null), isLoading: signal(false), error: signal(null), load: async () => undefined },
        },
        {
          provide: PortalScopeFacade,
          useValue: {
            load: async () => undefined,
            hasScope: () => managedSpaces().length > 0,
            managedSpaces,
            administeredSchools: () => managedSpaces().filter((s) => s.kind === 'SCHOOL_ROOT'),
            managedStandardSpaces: () => managedSpaces().filter((s) => s.kind !== 'SCHOOL_ROOT'),
          },
        },
        {
          provide: AuthFacade,
          useValue: {
            initialize,
            user: currentUser,
            isLoading: signal(false),
            errorCode: signal(null),
            googleSignInUrl: () => '/api/auth/web/login/google',
            userName: () => currentUser()?.email ?? '',
            isSuperAdmin: () => currentUser()?.globalRole === 'SUPER_ADMIN',
          },
        },
      ],
    });
  });

  it('redirects an anonymous visitor to login with the requested destination', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/s/home');
    const router = TestBed.inject(Router);
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/s/home');
    expect(router.url.split('?')[0]).toBe('/login');
  });

  it('denies a regular user access to administration', async () => {
    currentUser.set(user);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/s/home');
    expect(TestBed.inject(Router).url).toBe('/forbidden');
  });

  it('opens the portal to a school administrator, without the platform pages', async () => {
    currentUser.set(user);
    managedSpaces.set([{ id: 'r1', schoolId: 's1', name: 'Lycée Essos', kind: 'SCHOOL_ROOT' }]);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/s/home');
    expect(TestBed.inject(Router).url).toBe('/s/home');
    expect(harness.routeNativeElement?.textContent).toContain('Lycée Essos');

    await harness.navigateByUrl('/s/users');
    expect(TestBed.inject(Router).url).toBe('/forbidden');
  });

  it('allows a super administrator', async () => {
    currentUser.set({ ...user, globalRole: 'SUPER_ADMIN' });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/s/home');
    expect(TestBed.inject(Router).url).toBe('/s/home');
  });

  it('waits for restoration before deciding access and resolves the root route', async () => {
    initialize.mockImplementation(async () => {
      currentUser.set(user);
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    expect(initialize).toHaveBeenCalled();
    // Plus de page d'accueil des sessions : sans droit sur le portail, la page « accès refusé ».
    expect(TestBed.inject(Router).url).toBe('/forbidden');
  });
  it('keeps the layout while navigating to the account settings and toggles the sidebar', async () => {
    currentUser.set({ ...user, globalRole: 'SUPER_ADMIN' });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/s');
    expect(TestBed.inject(Router).url).toBe('/s/home');
    const layout = harness.routeNativeElement;
    const trigger = layout!.querySelector('[aria-controls="admin-sidebar"]') as HTMLButtonElement;
    const expanded = trigger.getAttribute('aria-expanded');
    trigger.click();
    harness.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).not.toBe(expanded);
    await harness.navigateByUrl('/s/account/profile');
    expect(harness.routeNativeElement).toBe(layout);
    expect(layout!.querySelector('h1')?.textContent).toBe('Informations personnelles');
    expect(layout!.querySelector('a[href="/s/account/profile"]')?.getAttribute('aria-current')).toBe(
      'page',
    );
  });

  it('checks permissions again when navigating between admin children', async () => {
    currentUser.set({ ...user, globalRole: 'SUPER_ADMIN' });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/s/home');
    currentUser.set(user);
    await harness.navigateByUrl('/s/account');
    expect(TestBed.inject(Router).url).toBe('/forbidden');
  });
});
