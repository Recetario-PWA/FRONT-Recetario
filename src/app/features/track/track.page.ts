import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular/standalone';
import { take } from 'rxjs';
import { Orders } from 'src/app/core/services/orders';
import { setTrackedTokens, trackedTokens } from 'src/app/core/stores/tracking.store';
import { formatMoney } from 'src/app/core/utils/whatsapp';

interface TrackedOrder {
  token: string;
  number: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  type: 'pickup' | 'delivery' | 'dine_in';
  table_number: number | null;
  total: number;
  created_at: string;
  items: { title: string; quantity: number; note: string | null }[];
}

const STATUS_TEXT: Record<TrackedOrder['status'], { label: string; message: string }> = {
  pending: { label: 'Pendiente', message: 'Tu pedido ya llegó al negocio. En cuanto lo confirmen te lo mostramos aquí.' },
  confirmed: { label: 'Confirmado', message: '¡El negocio confirmó tu pedido! Ya lo están preparando.' },
  completed: { label: 'Completado', message: 'Tu pedido está completado. ¡Provecho!' },
  cancelled: { label: 'Cancelado', message: 'El negocio canceló este pedido. Si tienes dudas, contáctalos.' },
};

const REFRESH_MS = 15000;

/** Seguimiento de pedidos sin cuenta: se consulta el estado con el código guardado en el dispositivo. */
@Component({
  selector: 'app-track',
  standalone: true,
  imports: [CommonModule, RouterLink, IonContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton],
  template: `
    <ion-header class="ion-no-border app-header" mode="ios">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button mode="md" defaultHref="/tabs/home" text="" icon="chevron-back-outline"></ion-back-button>
        </ion-buttons>
        <div class="app-page-head"><div><h1 class="app-page-title">Seguir mi pedido</h1></div></div>
      </ion-toolbar>
    </ion-header>

    <ion-content class="hide-scrollbar account-content">
      @if (loading()) {
        <p class="state">Cargando…</p>
      } @else if (list().length === 0) {
        <div class="app-empty">
          <h4>No hay pedidos por seguir</h4>
          <p>Los pedidos que hagas sin cuenta desde este dispositivo aparecerán aquí.</p>
          <ion-button class="app-btn" routerLink="/tabs/home">Ver menú</ion-button>
        </div>
      } @else {
        @for (o of list(); track o.token) {
          <article class="order-card">
            <div class="order-head">
              <strong>{{ o.number }}</strong>
              <span [class]="'badge ' + o.status">{{ text(o.status).label }}</span>
            </div>
            <small>{{ o.created_at | date: 'dd/MM/yyyy HH:mm' }}{{ o.type === 'dine_in' && o.table_number ? ' · Mesa ' + o.table_number : '' }}</small>
            <p class="track-message">{{ text(o.status).message }}</p>
            <ul>
              @for (i of o.items; track $index) {
                <li>{{ i.quantity }} × {{ i.title }}</li>
              }
            </ul>
            <div class="order-foot">
              <strong>{{ formatMoney(o.total) }}</strong>
              @if (o.status === 'completed' || o.status === 'cancelled') {
                <ion-button size="small" fill="clear" (click)="forget(o.token)">Quitar</ion-button>
              }
            </div>
          </article>
        }
        <p class="state track-hint">Se actualiza solo cada pocos segundos.</p>
      }
    </ion-content>
  `,
  styleUrls: ['../account/account.scss'],
  styles: [`.track-message { margin: 2px 0 4px; font-size: .95rem; } .track-hint { margin-top: 14px; font-size: .8rem; }`]
})
export class TrackPage implements OnInit, OnDestroy {
  readonly formatMoney = formatMoney;
  list = signal<TrackedOrder[]>([]);
  loading = signal(true);
  private timer?: ReturnType<typeof setInterval>;

  constructor(private orders: Orders) {}

  ngOnInit() {
    this.refresh();
    this.timer = setInterval(() => this.refresh(), REFRESH_MS);
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }

  text(status: TrackedOrder['status']) {
    return STATUS_TEXT[status];
  }

  forget(token: string) {
    setTrackedTokens(trackedTokens().filter((t) => t !== token));
    this.list.update((list) => list.filter((o) => o.token !== token));
  }

  private refresh() {
    const tokens = trackedTokens();
    if (tokens.length === 0) {
      this.list.set([]);
      this.loading.set(false);
      return;
    }
    this.orders.trackOrders(tokens).pipe(take(1)).subscribe({
      next: (response) => {
        const found: TrackedOrder[] = response?.data ?? [];
        this.list.set(found);
        // Códigos que el servidor ya no conoce se descartan
        const known = new Set(found.map((o) => o.token));
        if (tokens.some((t) => !known.has(t))) setTrackedTokens(tokens.filter((t) => known.has(t)));
        this.loading.set(false);
      },
      // Sin conexión: se conserva lo último que se vio y se reintenta
      error: () => this.loading.set(false),
    });
  }
}
