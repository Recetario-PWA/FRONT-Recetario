import { CommonModule } from '@angular/common';
import { Component, computed, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { IonSearchbar, IonHeader, IonLabel, IonToolbar, IonItem, IonContent, IonAvatar, IonText, IonButton, IonList, IonIcon, IonToggle, NavController, IonSkeletonText, IonThumbnail, LoadingController } from "@ionic/angular/standalone";
import { addIcons } from 'ionicons';
import { chevronForwardOutline, personOutline, restaurantOutline, settingsOutline, logOutOutline, chatbubblesOutline, moonOutline, pricetagOutline, receiptOutline } from 'ionicons/icons';
import { Auth } from 'src/app/core/services/auth';
import { Theme } from 'src/app/core/services/theme';
import { currentUser, userInfoLoading } from 'src/app/core/stores/auth.store';
import { clearfavList } from 'src/app/core/stores/favoriteRecipes.store';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  standalone: true,
  imports: [IonButton, IonSkeletonText, IonThumbnail, CommonModule, RouterModule, FormsModule, IonToggle, IonIcon, IonList, IonContent, IonItem, IonLabel, IonAvatar]
})
export class DashboardComponent  implements OnInit {
  public user = computed(() => currentUser());
  loadingUser = computed(() => userInfoLoading());

  icons: Record<string, string> = {
    'femenino': 'assets/img/avatarF.png',
    'masculino': 'assets/img/avatarM.png',
    '39 tipos de gays': 'assets/img/avatarG.png'
  }

  constructor(private router: Router, private authServive: Auth, private navCtrl: NavController, private loadingCtrl: LoadingController, public theme: Theme) {
    addIcons({ chevronForwardOutline, personOutline, restaurantOutline, settingsOutline, logOutOutline, chatbubblesOutline, moonOutline, pricetagOutline, receiptOutline }); 
  }

  ngOnInit() {}

  goToPage(page: string) {
    this.router.navigateByUrl(`/dashboard/${page}`);
    //this.navCtrl.navigateForward(['/dashboard/', page]);
  }

  getIcon(): string {
    const user = this.user();
    const genderKey = user?.gender?.toLowerCase() ?? 'default';
    return this.icons[genderKey] ?? 'https://ionicframework.com/docs/img/demos/avatar.svg';
  }

  async logout() {
    const loading = await this.loadingCtrl.create({
      message: 'Cerrando sesión...',
      spinner: 'crescent'
    });
    
    await loading.present();

    this.authServive.logout().subscribe({
      next: () => {
        loading.dismiss();
        this.navCtrl.navigateRoot(['/tabs/home']);
      },
      error: () => {
        loading.dismiss();
      }
    });
  }
}
