import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { normalizeRoutePath } from '../utils/menu-routing.util';

export const menuAccessGuard: CanActivateChildFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const targetRoute = normalizeRoutePath(state.url, '');

  if (route.routeConfig?.path === '**') {
    return true;
  }
  if (!auth.hasToken()) {
    return router.createUrlTree(['/login']);
  }
  if (auth.mustChangePassword()) {
    return router.createUrlTree(['/cambio-password-obbligatorio']);
  }
  if (!targetRoute) {
    return true;
  }

  const resolveAccess = () => {
    if (auth.hasRouteAccess(targetRoute)) {
      return true;
    }
    return router.createUrlTree([auth.firstAuthorizedRoute()]);
  };

  if (auth.shell()) {
    return resolveAccess();
  }

  return auth.ensureShell().pipe(
    map((shell) => {
      if (!shell) {
        return router.createUrlTree(['/login']);
      }
      if (auth.mustChangePassword()) {
        return router.createUrlTree(['/cambio-password-obbligatorio']);
      }
      return resolveAccess();
    }),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};
