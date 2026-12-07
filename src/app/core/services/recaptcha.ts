import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

declare const grecaptcha: any;

@Injectable({
  providedIn: 'root'
})
export class Recaptcha {
  private scriptPromise: Promise<void> | null = null;

  private loadScript(): Promise<void> {
    if (this.scriptPromise) {
      return this.scriptPromise;
    }

    this.scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://www.google.com/recaptcha/api.js?render=${environment.recaptchaSiteKey}`;
      script.async = true;
      script.onload = () => grecaptcha.ready(() => resolve());
      script.onerror = () => {
        this.scriptPromise = null; // permite reintentar
        reject(new Error('No se pudo cargar reCAPTCHA'));
      };
      document.head.appendChild(script);
    });

    return this.scriptPromise;
  }

  async execute(action: string): Promise<string> {
    await this.loadScript();
    return grecaptcha.execute(environment.recaptchaSiteKey, { action });
  }
}
