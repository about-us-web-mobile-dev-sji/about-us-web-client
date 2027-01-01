import type { Router, UrlTree } from '@angular/router';
import type { AuthenticatedUser } from '../domain/models/authenticated-user.model';

export const LOGIN_PATH = '/login';
const ADMIN_AREA = '/s';
/**
 * Tout le monde entre par l'accueil du portail : le super-administrateur, les
 * administrateurs d'école et les gérants y trouvent leur périmètre ; un compte sans
 * droit sur le portail est envoyé par portalGuard vers la page « accès refusé ».
 */
const HOME_BY_ROLE: Record<AuthenticatedUser['globalRole'], string> = {
  SUPER_ADMIN: '/s/home',
  USER: '/s/home',
};

/** Login page URL that brings the user back to the current page afterwards. */
export function loginRedirect(router: Router, returnUrl = router.url): UrlTree {
  const queryParams = isSafeReturnUrl(returnUrl) ? { returnUrl } : {};
  return router.createUrlTree([LOGIN_PATH], { queryParams });
}

/**
 * UC-15. Where to go after a successful login: the requested page when it is
 * an internal path the user may open, otherwise the home page of their role.
 * SUPER_ADMIN stays in the admin area. A USER may also return to the admin area
 * (`/s/…`): school administrators and space managers use it, and portalGuard
 * sends anyone without a scope to /forbidden.
 */
export function postLoginUrl(
  role: AuthenticatedUser['globalRole'],
  returnUrl: string | null,
): string {
  if (returnUrl && isSafeReturnUrl(returnUrl) && canOpen(role, returnUrl)) return returnUrl;
  return HOME_BY_ROLE[role];
}

/** Only same-app absolute paths: rejects "//host", "/\host", schemes and the login page itself. */
function isSafeReturnUrl(url: string): boolean {
  return (
    url.startsWith('/') &&
    !url.startsWith('//') &&
    !url.startsWith('/\\') &&
    !url.startsWith(LOGIN_PATH)
  );
}

function canOpen(role: AuthenticatedUser['globalRole'], url: string): boolean {
  const inAdminArea = url === ADMIN_AREA || url.startsWith(`${ADMIN_AREA}/`) || url.startsWith(`${ADMIN_AREA}?`);
  return role === 'SUPER_ADMIN' ? inAdminArea : true;
}
