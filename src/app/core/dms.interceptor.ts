import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export const dmsInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.includes(environment.dmsApiBase)) {
    return next(req);
  }

  const user = inject(AuthService).getCurrentUser();
  const userId = user?.id?.toString() ?? user?.nombre ?? 'anonymous';

  let headers = req.headers.set('X-User-Id', userId);
  if (environment.dmsApiKey) {
    headers = headers.set('X-Api-Key', environment.dmsApiKey);
  }

  return next(req.clone({ headers }));
};
