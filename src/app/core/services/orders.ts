import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { OrderType } from '../utils/whatsapp';

export interface Coupon {
  id: number;
  code: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  min_order: number;
  ends_at: string | null;
  requires_account: boolean;
}

export interface OrderLine {
  recipe_id: number;
  title: string;
  price: number;
  quantity: number;
  note: string | null;
}

export interface SavedOrder {
  id: number;
  number: string;
  type: OrderType;
  customer_name: string;
  address: string | null;
  table_number: number | null;
  notes: string | null;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  coupon_code: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
  items: OrderLine[];
}

export interface OrderPayload {
  items: { recipe_id: number; quantity: number; note: string }[];
  type: OrderType;
  customer_name?: string;
  address?: string;
  table?: number | null;
  notes?: string;
  coupon_code?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class Orders {
  constructor(private http: HttpClient) {}

  // Registra el pedido; los precios y el descuento los calcula la API
  createOrder(payload: OrderPayload) {
    return this.http.post<any>(`${environment.apiUrlBase}orders`, payload);
  }

  // Estado de los pedidos hechos sin cuenta, con los códigos guardados en este dispositivo
  trackOrders(tokens: string[]) {
    return this.http.post<any>(`orders/track`, { tokens });
  }

  myOrders() {
    return this.http.get<any>(`${environment.apiUrlBase}orders/mine`);
  }

  validateCoupon(code: string, subtotal: number) {
    return this.http.post<any>(`${environment.apiUrlBase}coupons/validate`, { code, subtotal });
  }

  myCoupons() {
    return this.http.get<any>(`${environment.apiUrlBase}coupons/mine`);
  }
}
