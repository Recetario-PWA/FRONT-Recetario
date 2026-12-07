import { CanActivateChildFn, Router } from '@angular/router';
import { Auth } from '../services/auth';
import { inject } from '@angular/core';
import { map } from 'rxjs';

export const tokenGuard: CanActivateChildFn = (route, state) => {
  const authService = inject(Auth);
  const router = inject(Router);

  return authService.checkSession().pipe(
    map(isAuth => isAuth ? true : router.createUrlTree(['/welcome']))
  );
};
