import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthFacade } from '../../../auth';
import { loginRedirect } from '../../../auth/application/auth-navigation';
import { PortalScopeFacade } from '../../application/portal-scope.facade';

/**
 * Le portail est ouvert au super-administrateur, aux administrateurs d'école et aux
 * gestionnaires d'espace (§4.5). Chaque page vérifie ensuite ses propres droits côté API.
 */
export function portalGuard(): CanActivateFn {
  return async (_route, state) => {
    const auth = inject(AuthFacade);
    const scope = inject(PortalScopeFacade);
    const router = inject(Router);
    await auth.initialize();

    const user = auth.user();
    if (!user) return loginRedirect(router, state.url);
    if (user.globalRole === 'SUPER_ADMIN') return true;
    await scope.load(user.id);
    return scope.hasScope() ? true : router.createUrlTree(['/forbidden']);
  };
}
