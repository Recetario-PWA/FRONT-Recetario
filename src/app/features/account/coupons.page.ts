import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular/standalone';
import { take } from 'rxjs';
import { Coupon, Orders } from 'src/app/core/services/orders';
import { pendingCoupon } from 'src/app/core/stores/coupon.store';
import { formatMoney } from 'src/app/core/utils/whatsapp';

@Component({
  selector: 'app-coupons',
  standalone: true,
  imports: [CommonModule, IonContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton],
  template: `
    <ion-header class="ion-no-border app-header" mode="ios">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button mode="md" defaultHref="/tabs/dashboard" text="" icon="chevron-back-outline"></ion-back-button>
        </ion-buttons>
        <div class="app-page-head"><div><h1 class="app-page-title">Mis cupones</h1></div></div>
      </ion-toolbar>
    </ion-header>

    <ion-content class="hide-scrollbar account-content">
      @if (loading()) {
        <p class="state">Cargando…</p>
      } @else if (coupons().length === 0) {
        <div class="app-empty">
          <h4>No tienes cupones por ahora</h4>
          <p>Cuando haya promociones para ti aparecerán aquí.</p>
        </div>
      } @else {
        @for (c of coupons(); track c.id) {
          <article class="coupon-card">
            <div class="coupon-value">{{ c.type === 'percent' ? c.value + '%' : formatMoney(c.value) }}</div>
            <div class="coupon-info">
              <strong>{{ c.code }}</strong>
              <span>{{ c.description }}</span>
              @if (c.ends_at) { <small>Vence el {{ c.ends_at | date: 'dd/MM/yyyy' }}</small> }
            </div>
            <ion-button size="small" class="app-btn" (click)="use(c)">Usar</ion-button>
          </article>
        }
      }
    </ion-content>
  `,
  styleUrls: ['./account.scss']
})
export class CouponsPage implements OnInit {
  readonly formatMoney = formatMoney;
  coupons = signal<Coupon[]>([]);
  loading = signal(true);

  constructor(private orders: Orders, private router: Router) {}

  ngOnInit() {
    this.orders.myCoupons().pipe(take(1)).subscribe({
      next: (response) => {
        this.coupons.set(response?.data ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  // Deja el cupón elegido para que el carrito lo aplique
  use(coupon: Coupon) {
    pendingCoupon.set(coupon.code);
    this.router.navigateByUrl('/cart');
  }
}
