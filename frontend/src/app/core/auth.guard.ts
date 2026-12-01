import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/painel/login']);
  }
  if (auth.user()) {
    return true;
  }
  return auth.refreshMe().pipe(
    map((me) => (me ? true : router.createUrlTree(['/painel/login'])))
  );
};

export const ownerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/painel/login']);
  }
  if (auth.user()) {
    return auth.isOwner() ? true : router.createUrlTree(['/painel']);
  }
  return auth.refreshMe().pipe(
    map((me) => {
      if (!me) return router.createUrlTree(['/painel/login']);
      return me.user.role === 'OWNER' ? true : router.createUrlTree(['/painel']);
    })
  );
};
