import { signal } from '@angular/core';

// Cupón elegido en "Mis cupones" que el carrito aplica al abrirse
export const pendingCoupon = signal<string | null>(null);
