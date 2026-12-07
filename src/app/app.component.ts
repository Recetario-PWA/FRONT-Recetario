import { Component, effect } from '@angular/core';
import { IonApp, IonRouterOutlet, IonAlert } from '@ionic/angular/standalone';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, first } from 'rxjs';
import { CommonModule } from '@angular/common';
import { AlertController } from '@ionic/angular';
import { Auth } from './core/services/auth';
import { User } from './core/services/user';
import { PushService } from './core/services/push';
import { Theme } from './core/services/theme';
import { Business } from './core/services/business';
import { setTableNumber } from './core/stores/cart.store';
import { addIcons } from 'ionicons';
import { restaurantOutline, restaurant, mailOutline, lockClosedOutline, keyOutline, personAddOutline, moonOutline, chevronBackOutline } from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [CommonModule, IonApp, IonRouterOutlet, IonAlert],
})
export class AppComponent {

  constructor(private authService: Auth, private userService: User,  private pushNotifications: PushService,private swUpdate: SwUpdate, private alertController: AlertController, private pushNotificationService: PushService, private theme: Theme, private business: Business) {
    this.theme.init();

    // Configuración del negocio (WhatsApp, tipos de pedido) y mesa si entró por el QR (?mesa=5)
    this.business.load();
    const mesa = Number(new URLSearchParams(window.location.search).get('mesa'));
    if (Number.isInteger(mesa) && mesa > 0) {
      setTableNumber(mesa);
    }

    addIcons({ restaurantOutline, restaurant, mailOutline, lockClosedOutline, keyOutline, personAddOutline, moonOutline, chevronBackOutline });

    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates.pipe(
        filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY')
      ).subscribe(() => {
        this.showUpdateAlert();
      });

      this.swUpdate.checkForUpdate();
    }
  }

  ngOnInit() {
    this.authService.getUserInfo().subscribe({
      next: user => {
        if (user?.data?.id) {
          this.pushNotifications.init(user.data.id.toString());
          this.userService.getNotifications();
        }
      },
      error: () => {}
    });
  }

  async showUpdateAlert() {
    const alert = await this.alertController.create({
      header: '¡Actualización disponible!',
      message: 'Descubre funciones nuevas y mejoras que harán tu experiencia aún mejor.',
      backdropDismiss: false,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Actualizar',
          handler: () => {
            this.swUpdate.activateUpdate().then(() => window.location.reload());
          },
        },
      ],
    });

    await alert.present();
  }
}