import { Injectable, NgZone, signal } from '@angular/core';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { Auth } from './auth';
import { environment } from 'src/environments/environment';
import { ToastController } from '@ionic/angular/standalone';
import { User } from './user';

@Injectable({
  providedIn: 'root'
})
export class Notifications {
  private echo!: Echo<any>;
  private echoInitialized = false;
  message: string = '';

  constructor(private userService: User, private authService: Auth, private toastCtrl: ToastController) {}

  public subscribeToUserNotifications(userId: number) {

    if (!this.echoInitialized) {
      (window as any).Pusher = Pusher;

      this.echo = new Echo({
        broadcaster: 'pusher',
        key: environment.pusher.key,
        cluster: environment.pusher.cluster,
        forceTLS: true,
        authEndpoint: `${environment.apiUrlBase}broadcasting/auth`,
        authorizer: (channel: any) => ({
          authorize: (socketId: string, callback: (error: any, data?: any) => void) => {
            fetch(`${environment.apiUrlBase}broadcasting/auth`, {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
            })
              .then(res => {
                if (!res.ok) throw new Error(`Broadcast auth ${res.status}`);
                return res.json();
              })
              .then(data => callback(null, data))
              .catch(err => callback(err));
          },
        }),
      } as any);

      this.echoInitialized = true;
  }

  //ESTO NOMAS ES PARA DEPURAR
/*if (this.echo && this.echo.connector) {
    const pusher = (this.echo.connector as any).pusher;

    pusher.connection.bind('state_change', (states: any) => {
      console.log('Pusher state change:', states);
    });

    pusher.bind('pusher:subscription_error', (status: number, data: any) => {
      console.log('Pusher subscription error:', status, data);
    });

    (pusher as any).logToConsole = true;
  }*/

  this.echo.private(`App.Models.User.${userId}`).listen('.new.comment', async (event: any) => {
      this.userService.getNotifications();
      const message = `${event.user.user_name} comentó en tu receta "${event.recipe.title}"`;

      await this.presentToast(message);
  });

  this.echo.private(`App.Models.User.${userId}`).listen('.approve.request', async (event: any) => {
    this.userService.getNotifications();
    
    if (event.status === 'aprobado') {
      this.message = `Tu solicitud de cambio de rol ha sido aprobada por el administrador`;
      try {
        window.location.reload();
      } catch (error) {
        console.error('❌ Error al actualizar usuario:', error);
      }
    } else if (event.status === 'denegado') {
      this.message = `Tu solicitud de cambio de rol ha sido rechazada`;
    }

    await this.presentToast(this.message);
  });
}

  private async presentToast(message: string) {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2500,
      position: 'top',
      swipeGesture: 'vertical',
    });
    await toast.present();
  }
}
