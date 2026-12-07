import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { catchError, finalize, from, map, Observable, of, shareReplay, switchMap, tap } from 'rxjs';
import { currentUser, userInfoLoading } from '../stores/auth.store';
import { clearfavList } from '../stores/favoriteRecipes.store';
import { Recipe } from './recipes/recipe';
import { PushService } from './push';
import { Recaptcha } from './recaptcha';
import { AlertController } from '@ionic/angular/standalone';

@Injectable({
  providedIn: 'root'
})
export class Auth {
  private baseUrl: string;
  private userInfoRequest$: Observable<any> | null = null;

  constructor(private httpClient: HttpClient, private push: PushService, private alertCtrl: AlertController, private recaptcha: Recaptcha, private recipeService: Recipe){
    this.baseUrl = `${environment.apiUrlBase}auth/`;
  }

  private withCaptcha(action: string, data: any): Observable<any> {
    return from(this.recaptcha.execute(action)).pipe(
      map(captcha => ({ ...data, captcha }))
    );
  }

  login(loginData: any): Observable<any>{
    return this.withCaptcha('login', loginData).pipe(
      switchMap(body => this.httpClient.post(`${this.baseUrl}login`, body))
    );
  }

  register(registerData: any): Observable<any> {
    return this.withCaptcha('register', registerData).pipe(
      switchMap(body => this.httpClient.post(`${this.baseUrl}register`, body))
    );
  }

  verifyCode(data: any): Observable<any> {
    return this.httpClient.post(`${this.baseUrl}code`, data);
  }

  checkSession(): Observable<boolean> {
    if (currentUser()) {
      return of(true);
    }
    return this.getUserInfo().pipe(
      map(response => !!response?.result),
      catchError(() => of(false))
    );
  }

  changePassword(data: any): Observable<any> {
    return this.httpClient.put(`${this.baseUrl}change-password`, data);
  }
  
  sendCode(data: any): Observable<any> {
    return this.withCaptcha('resend_code', data).pipe(
      switchMap(body => this.httpClient.post(`${this.baseUrl}resend-code`, body))
    );
  }

  getUserInfo(): Observable<any> {
    if (this.userInfoRequest$) {
      return this.userInfoRequest$;
    }
    userInfoLoading.set(true);
    this.userInfoRequest$ = this.httpClient.get<any>(`${this.baseUrl}about-me`).pipe(
      tap({
        next: (response) => {
          if (response.result) {
            currentUser.set(response.data);
            this.recipeService.loadFavorites();
          } else {
            currentUser.set(null);
          }
          userInfoLoading.set(false);
        },
        error: () => {
          currentUser.set(null);
          userInfoLoading.set(false);
        }
      }),
      finalize(() => (this.userInfoRequest$ = null)),
      shareReplay({ bufferSize: 1, refCount: false })
    );
    return this.userInfoRequest$;
  }

  resendActivation(email: string): Observable<any> {
    return this.withCaptcha('resend_activation', { email }).pipe(
      switchMap(body => this.httpClient.post(`${this.baseUrl}resend-activation`, body))
    );
  }

  resendCode(email: any): Observable<any> {
    return this.sendCode({ email: email });
  }

  logout(): Observable<any> {
    return this.httpClient.post(`${this.baseUrl}logout`, '').pipe(
      switchMap(() =>
        from(this.push.clear())
      ),
      tap(() => {
        currentUser.set(null);
        clearfavList();
      })
    );
  }
}
