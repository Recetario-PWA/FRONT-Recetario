import { CommonModule } from '@angular/common';
import { Component, computed, effect, OnInit, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonToolbar, AlertController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { trashOutline, logoWhatsapp, pricetagOutline, closeCircle, checkmarkCircleOutline } from 'ionicons/icons';
import { take, timeout } from 'rxjs';
import { Orders } from 'src/app/core/services/orders';
import { Recipe } from 'src/app/core/services/recipes/recipe';
import { pendingCoupon } from 'src/app/core/stores/coupon.store';
import { businessSettings, orderingAvailable } from 'src/app/core/stores/business.store';
import { MAX_QUANTITY, cartItems, cartSubtotal, clearCart, refreshCartItem, removeFromCart, setCartNote, setCartQuantity, tableNumber } from 'src/app/core/stores/cart.store';
import { currentUser } from 'src/app/core/stores/auth.store';
import { addTrackedToken } from 'src/app/core/stores/tracking.store';
import { OrderType, buildOrderMessage, buildWhatsAppUrl, formatMoney } from 'src/app/core/utils/whatsapp';

const TYPE_LABELS: Record<OrderType, string> = {
  pickup: 'Pasar a recoger',
  delivery: 'A domicilio',
  dine_in: 'En mesa',
};

@Component({
  selector: 'app-cart',
  templateUrl: './cart.page.html',
  styleUrls: ['./cart.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IonContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonIcon]
})
export class CartPage implements OnInit {
  readonly MAX_QUANTITY = MAX_QUANTITY;
  readonly formatMoney = formatMoney;

  items = cartItems;
  subtotal = cartSubtotal;
  settings = businessSettings;
  orderingAvailable = orderingAvailable;

  // Platillos del carrito que ya no están disponibles en el menú
  unavailableIds = signal<Set<number>>(new Set());

  // Con sesión iniciada el pedido sale a nombre de la cuenta; solo los invitados escriben su nombre
  loggedIn = computed(() => !!currentUser());
  // Quien no tiene cuenta no puede ver el estado de su pedido en la app: se le abre WhatsApp para hablar con el negocio
  viaWhatsApp = computed(() => !this.loggedIn() && !!this.settings()?.whatsapp_number);
  tableFromQr = computed(() => (tableNumber() ?? 0) > 0);
  customerName = signal('');
  address = signal('');
  tableInput = signal(tableNumber() ? String(tableNumber()) : '');
  notes = signal('');
  private selectedType = signal<OrderType | null>(null);

  // Tipos de pedido que el negocio tiene activos
  availableTypes = computed(() => {
    const s = this.settings();
    const types: { value: OrderType; label: string }[] = [];
    if (s?.pickup_enabled) types.push({ value: 'pickup', label: TYPE_LABELS.pickup });
    if (s?.delivery_enabled) types.push({ value: 'delivery', label: TYPE_LABELS.delivery });
    // «En mesa» solo existe si el cliente entró escaneando el QR de una mesa
    if (s?.dine_in_enabled && tableNumber()) types.push({ value: 'dine_in', label: TYPE_LABELS.dine_in });
    return types;
  });

  // Si entró por el QR de una mesa, "En mesa" viene elegido; si no, el primero disponible
  type = computed<OrderType | null>(() => {
    const chosen = this.selectedType();
    const types = this.availableTypes();

    if (chosen && types.some(t => t.value === chosen)) return chosen;
    if (tableNumber() && types.some(t => t.value === 'dine_in')) return 'dine_in';
    return types[0]?.value ?? null;
  });

  deliveryFee = computed(() => (this.type() === 'delivery' ? (this.settings()?.delivery_fee ?? 0) : 0));
  // Cupón aplicado (validado por la API)
  couponInput = signal('');
  coupon = signal<{ code: string; discount: number } | null>(null);
  couponError = signal('');
  couponLoading = signal(false);
  sending = signal(false);

  discount = computed(() => this.coupon()?.discount ?? 0);
  total = computed(() => Math.max(0, this.subtotal() - this.discount() + this.deliveryFee()));

  tableValid = computed(() => {
    const n = Number(this.tableInput());
    const max = this.settings()?.tables_count ?? 0;
    return Number.isInteger(n) && n > 0 && (max === 0 || n <= max);
  });

  canSend = computed(() => {
    if (!this.orderingAvailable() || this.items().length === 0) return false;
    if (this.unavailableIds().size > 0) return false;
    if (!this.loggedIn() && this.customerName().trim().length < 2) return false;

    switch (this.type()) {
      case 'delivery': return this.address().trim().length >= 5;
      case 'dine_in': return this.tableValid();
      case 'pickup': return true;
      default: return false;
    }
  });

  constructor(private recipeService: Recipe, private orders: Orders, private alertCtrl: AlertController, private router: Router) {
    addIcons({ trashOutline, logoWhatsapp, pricetagOutline, closeCircle, checkmarkCircleOutline });

    // Si cambia el subtotal, el descuento se recalcula con la API
    effect(() => {
      const subtotal = this.subtotal();
      const applied = untracked(() => this.coupon());
      if (applied) untracked(() => this.checkCoupon(applied.code, subtotal, true));
    });
  }

  ngOnInit() {
    this.syncWithMenu();

    // Viene de "Mis cupones"
    const code = pendingCoupon();
    if (code) {
      pendingCoupon.set(null);
      this.couponInput.set(code);
      this.applyCoupon();
    }
  }

  // Los precios y la disponibilidad pueden haber cambiado desde que se agregó al carrito
  private syncWithMenu() {
    this.recipeService.getAllRecipes().pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        const menu: any[] = Array.isArray(response?.data) ? response.data : [];
        const unavailable = new Set<number>();

        for (const item of this.items()) {
          const dish = menu.find(r => r.id === item.id);
          if (!dish || !dish.available) {
            unavailable.add(item.id);
          } else {
            refreshCartItem(item.id, { title: dish.title, price: dish.price });
          }
        }

        this.unavailableIds.set(unavailable);
      },
      error: (error) => console.log(error)
    });
  }

  changeQuantity(id: number, delta: number, current: number) {
    setCartQuantity(id, current + delta);
  }

  onNote(id: number, value: string) {
    setCartNote(id, value);
  }

  remove(id: number) {
    removeFromCart(id);
    this.unavailableIds.update(set => {
      const next = new Set(set);
      next.delete(id);
      return next;
    });
  }

  selectType(type: OrderType) {
    this.selectedType.set(type);
  }

  async clear() {
    const alert = await this.alertCtrl.create({
      header: 'Vaciar pedido',
      message: '¿Quitar todos los platillos de tu pedido?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Vaciar', role: 'destructive', handler: () => { clearCart(); this.unavailableIds.set(new Set()); } },
      ],
    });
    await alert.present();
  }

  applyCoupon() {
    const code = this.couponInput().trim().toUpperCase();
    if (!code || this.couponLoading()) return;
    this.checkCoupon(code, this.subtotal(), false);
  }

  removeCoupon() {
    this.coupon.set(null);
    this.couponInput.set('');
    this.couponError.set('');
  }

  private checkCoupon(code: string, subtotal: number, silent: boolean) {
    if (!silent) {
      this.couponLoading.set(true);
      this.couponError.set('');
    }

    this.orders.validateCoupon(code, subtotal).pipe(take(1)).subscribe({
      next: (response) => {
        this.couponLoading.set(false);
        this.coupon.set({ code: response.data.coupon.code, discount: response.data.discount });
        this.couponError.set('');
      },
      error: (error) => {
        this.couponLoading.set(false);
        // Al recalcular, si el cupón ya no aplica (ej. bajó del mínimo) se quita y se avisa
        this.coupon.set(null);
        this.couponError.set(error?.error?.msg ?? 'No se pudo validar el cupón.');
      }
    });
  }

  private async showError(message: string) {
    const alert = await this.alertCtrl.create({ header: 'No se pudo enviar', message, buttons: ['Entendido'] });
    await alert.present();
  }

  // Se guarda el pedido en la API (número, precios y descuento reales); al negocio le aparece en su panel
  async sendOrder() {
    const type = this.type();
    if (!this.canSend() || this.sending() || !type) return;

    this.sending.set(true);

    this.orders.createOrder({
      items: this.items().map(i => ({ recipe_id: i.id, quantity: i.quantity, note: i.note })),
      type,
      customer_name: this.loggedIn() ? undefined : this.customerName().trim(),
      address: type === 'delivery' ? this.address().trim() : undefined,
      table: type === 'dine_in' ? Number(this.tableInput()) : null,
      notes: this.notes().trim() || undefined,
      coupon_code: this.coupon()?.code ?? null,
    }).pipe(take(1)).subscribe({
      next: async (response) => {
        this.sending.set(false);
        const order = response.data;
        const s = this.settings();
        if (!this.loggedIn() && order.tracking_token) addTrackedToken(order.tracking_token);

        // Invitado: además de quedar registrado, se abre WhatsApp con el pedido ya escrito
        if (this.viaWhatsApp() && s?.whatsapp_number) {
          const message = buildOrderMessage({
            businessName: s.business_name,
            items: this.items(),
            type,
            customerName: this.customerName(),
            address: this.address(),
            table: Number(this.tableInput()) || null,
            notes: this.notes(),
            deliveryFee: Number(order.delivery_fee),
            discount: Number(order.discount),
            couponCode: order.coupon_code,
            orderNumber: order.number,
          });
          const url = buildWhatsAppUrl(s.whatsapp_number, message);
          clearCart();
          this.removeCoupon();
          // Si el navegador bloquea la ventana nueva (pasa tras una petición), se navega en la misma
          if (window.open(url, '_blank', 'noopener')) {
            this.router.navigateByUrl('/track');
          } else {
            window.location.href = url;
          }
          return;
        }

        clearCart();
        this.removeCoupon();

        const alert = await this.alertCtrl.create({
          header: '¡Pedido enviado!',
          message: this.loggedIn()
            ? `Tu pedido ${order.number} ya le llegó al negocio. Te lo confirmarán en breve.`
            : `Tu pedido ${order.number} ya le llegó al negocio. Aquí podrás ver cuándo lo confirmen.`,
          buttons: ['Listo'],
        });
        await alert.present();
        this.router.navigateByUrl(this.loggedIn() ? '/tabs/home' : '/track');
      },
      error: (error) => {
        this.sending.set(false);
        console.error('Error al registrar el pedido', error);
        const code = error?.status === 0 ? 'sin respuesta del servidor' : `código ${error?.status}`;
        this.showError(error?.error?.msg ?? `Revisa tu conexión e inténtalo de nuevo (${code}).`);
      }
    });
  }
}