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

/**
 * Les pages d'une école (liste, organigramme, membres, invitations) sont réservées au
 * super-administrateur et aux administrateurs de l'école. Un gérant d'espace n'y entre
 * pas : il n'a accès qu'à son espace, sous /s/spaces/:spaceId. Un ancien lien vers son
 * espace dans l'organigramme y est redirigé.
 */
export function schoolAdminGuard(): CanActivateFn {
  return async (route, state) => {
    const auth = inject(AuthFacade);
    const scope = inject(PortalScopeFacade);
    const router = inject(Router);
    await auth.initialize();

    const user = auth.user();
    if (!user) return loginRedirect(router, state.url);
    if (user.globalRole === 'SUPER_ADMIN') return true;
    await scope.load(user.id);

    const schoolId = route.paramMap.get('schoolId');
    const administered = scope.administeredSchools();
    if (schoolId ? administered.some((space) => space.schoolId === schoolId) : administered.length > 0) return true;

    const spaceLink = /^\/s\/schools\/[^/?#]+\/spaces\/([^/?#]+)(\/[^?#]*)?/.exec(state.url);
    if (spaceLink) return router.parseUrl(`/s/spaces/${spaceLink[1]}${spaceLink[2] ?? ''}`);
    return router.createUrlTree(['/s/home']);
  };
}
