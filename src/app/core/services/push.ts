import { Injectable, signal } from '@angular/core';
import { environment } from 'src/environments/environment';

declare var PusherPushNotifications: any;

export type PushState = 'unsupported' | 'needs-install' | 'default' | 'granted' | 'denied';

@Injectable({
  providedIn: 'root'
})
export class PushService {
  private beamsClient: any;

  readonly state = signal<PushState>(this.detectState());

  constructor() {}

  private detectState(): PushState {
    const ua = navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = (navigator as any).standalone === true || window.matchMedia('(display-mode: standalone)').matches;

    if (isIos && !standalone) return 'needs-install';
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported';
    return Notification.permission as PushState;
  }

  public refresh() {
    this.state.set(this.detectState());
  }

  private loadBeamsScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).PusherPushNotifications) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://js.pusher.com/beams/2.1.0/push-notifications-cdn.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = (err) => reject(err);
      document.body.appendChild(script);
    });
  }

  private async subscribe(userId: string, retry = true): Promise<void> {
    try {
      await this.loadBeamsScript();

      const Beams = (window as any).PusherPushNotifications;
      if (!Beams) {
        console.error('⚠️ PusherPushNotifications no está definido en window');
        return;
      }

      this.beamsClient = new Beams.Client({
        instanceId: environment.pusher.instanceId
      });

      await this.beamsClient.start();
      await this.beamsClient.addDeviceInterest(`user-${userId}`);
    } catch (error: any) {
      const is401 = /401|Token error|not registered/i.test(String(error?.message ?? error));
      if (retry && is401) {
        await this.resetLocalSubscription();
        return this.subscribe(userId, false);
      }
      console.error('Error inicializando Beams:', error);
    }
  }

  private async resetLocalSubscription() {
    try {
      if (this.beamsClient) {
        await this.beamsClient.clearAllState();
      }
    } catch {}
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      await sub?.unsubscribe();
    } catch {}
  }

  public async init(userId: string) {
    this.refresh();
    if (this.state() !== 'granted') return;
    await this.subscribe(userId);
  }

  public async enable(userId: string): Promise<PushState> {
    if (!('Notification' in window)) {
      this.refresh();
      return this.state();
    }

    const permission = await Notification.requestPermission();
    this.refresh();

    if (permission === 'granted') {
      await this.subscribe(userId);
    }
    return this.state();
  }

  public async clear() {
    try {
      if (this.beamsClient) {
        await this.beamsClient.clearAllState();
      }
    } catch (error) {
      console.error('Error limpiando Beams:', error);
    }
  }
}
