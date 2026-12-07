import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

function readXsrfCookie(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export const tokenHandlerInterceptor: HttpInterceptorFn = (req, next) => {
  const http = inject(HttpClient);

  const base = req.clone({
    withCredentials: true,
    headers: req.headers.set('Accept', 'application/json')
  });

  const isApi = req.url.startsWith(environment.apiUrlBase);
  if (!isApi || SAFE_METHODS.includes(req.method)) {
    return next(base);
  }

  const send = () => {
    const xsrf = readXsrfCookie();
    return next(xsrf ? base.clone({ headers: base.headers.set('X-XSRF-TOKEN', xsrf) }) : base);
  };

  const csrfUrl = environment.apiUrlBase.replace(/api\/?$/, '') + 'sanctum/csrf-cookie';
  const refreshAndSend = () => http.get(csrfUrl, { withCredentials: true }).pipe(switchMap(() => send()));

  // 419: la cookie CSRF/sesión venció o quedó de otra sesión; se renueva y se reintenta una sola vez
  const sendWithRetry = () => send().pipe(
    catchError((error) => error?.status === 419 ? refreshAndSend() : throwError(() => error))
  );

  return readXsrfCookie() ? sendWithRetry() : refreshAndSend();
};
