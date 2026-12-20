import { Component, computed } from '@angular/core';
import { Router } from '@angular/router';
import { IonIcon, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { currentUser } from 'src/app/core/stores/auth.store';
import { orderingAvailable } from 'src/app/core/stores/business.store';
import { cartCount, cartSubtotal } from 'src/app/core/stores/cart.store';
import { trackedTokens } from 'src/app/core/stores/tracking.store';
import { formatMoney } from 'src/app/core/utils/whatsapp';
import { homeOutline, heartOutline, personOutline, home, heart, person, restaurantOutline, restaurant } from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  templateUrl: './tabs.component.html',
  styleUrls: ['./tabs.component.scss'],
  standalone: true,
  imports: [IonTabs, IonTabButton, IonTabBar, IonIcon]
})
export class TabsComponent {
  user = computed(() => currentUser());

  cartCount = cartCount;
  cartSubtotal = cartSubtotal;
  formatMoney = formatMoney;
  showCartBar = computed(() => orderingAvailable() && cartCount() > 0);

  showTrackBar = computed(() => !this.showCartBar() && trackedTokens().length > 0);

  goToTrack() {
    this.router.navigateByUrl('/track');
  }

  goToCart() {
    this.router.navigateByUrl('/cart');
  }

  isTabActive(tabName: string): boolean {
    return this.router.url.includes(`/tabs/${tabName}`);
  }

  constructor(private router: Router) {
    addIcons({ homeOutline, heartOutline, personOutline, home, heart, person, restaurantOutline, restaurant });
  }
}
