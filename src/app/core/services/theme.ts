import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'theme';

@Injectable({
  providedIn: 'root'
})
export class Theme {
  dark = signal(false);
  private media = window.matchMedia('(prefers-color-scheme: dark)');

  init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    this.apply(saved ? saved === 'dark' : this.media.matches);

    this.media.addEventListener('change', (e) => {
      if (!localStorage.getItem(STORAGE_KEY)) {
        this.apply(e.matches);
      }
    });
  }

  set(dark: boolean) {
    localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
    this.apply(dark);
  }

  private apply(dark: boolean) {
    this.dark.set(dark);
    document.documentElement.classList.toggle('ion-palette-dark', dark);
  }
}
