import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { switchMap } from 'rxjs';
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

  if (readXsrfCookie()) {
    return send();
  }

  const csrfUrl = environment.apiUrlBase.replace(/api\/?$/, '') + 'sanctum/csrf-cookie';
  return http.get(csrfUrl, { withCredentials: true }).pipe(switchMap(() => send()));
};
