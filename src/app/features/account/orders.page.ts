import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular/standalone';
import { take } from 'rxjs';
import { Orders, SavedOrder } from 'src/app/core/services/orders';
import { addToCart } from 'src/app/core/stores/cart.store';
import { formatMoney } from 'src/app/core/utils/whatsapp';

const STATUS_LABELS: Record<SavedOrder['status'], string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, IonContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton],
  template: `
    <ion-header class="ion-no-border app-header" mode="ios">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button mode="md" defaultHref="/tabs/dashboard" text="" icon="chevron-back-outline"></ion-back-button>
        </ion-buttons>
        <div class="app-page-head"><div><h1 class="app-page-title">Mis pedidos</h1></div></div>
      </ion-toolbar>
    </ion-header>

    <ion-content class="hide-scrollbar account-content">
      @if (loading()) {
        <p class="state">Cargando…</p>
      } @else if (list().length === 0) {
        <div class="app-empty">
          <h4>Aún no tienes pedidos</h4>
          <p>Tus pedidos con sesión iniciada aparecerán aquí.</p>
        </div>
      } @else {
        @for (o of list(); track o.id) {
          <article class="order-card">
            <div class="order-head">
              <strong>{{ o.number }}</strong>
              <span class="badge" [class]="'badge ' + o.status">{{ label(o.status) }}</span>
            </div>
            <small>{{ o.created_at | date: 'dd/MM/yyyy HH:mm' }}</small>
            <ul>
              @for (i of o.items; track i.recipe_id) {
                <li>{{ i.quantity }} × {{ i.title }}</li>
              }
            </ul>
            <div class="order-foot">
              <strong>{{ formatMoney(o.total) }}</strong>
              <ion-button size="small" fill="outline" class="app-btn" (click)="reorder(o)">Pedir de nuevo</ion-button>
            </div>
          </article>
        }
      }
    </ion-content>
  `,
  styleUrls: ['./account.scss']
})
export class OrdersPage implements OnInit {
  readonly formatMoney = formatMoney;
  list = signal<SavedOrder[]>([]);
  loading = signal(true);

  constructor(private orders: Orders, private router: Router) {}

  ngOnInit() {
    this.orders.myOrders().pipe(take(1)).subscribe({
      next: (response) => {
        this.list.set(response?.data ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  label(status: SavedOrder['status']) {
    return STATUS_LABELS[status];
  }

  // Vuelve a llenar el carrito; el carrito revisa precios y disponibilidad actuales
  reorder(order: SavedOrder) {
    for (const item of order.items) {
      if (item.recipe_id) {
        addToCart({ id: item.recipe_id, title: item.title, price: Number(item.price) }, item.quantity);
      }
    }
    this.router.navigateByUrl('/cart');
  }
}
