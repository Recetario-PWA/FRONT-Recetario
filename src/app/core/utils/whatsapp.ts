import { CartItem } from '../stores/cart.store';

export type OrderType = 'pickup' | 'delivery' | 'dine_in';

export interface OrderData {
  businessName: string;
  items: CartItem[];
  type: OrderType;
  customerName: string;
  address?: string;
  table?: number | null;
  notes?: string;
  deliveryFee?: number;
  discount?: number;
  couponCode?: string | null;
  orderNumber?: string;
}

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function formatMoney(value: number): string {
  return money.format(value);
}

// Texto del pedido que se manda por WhatsApp
export function buildOrderMessage(order: OrderData): string {
  const ref = order.orderNumber ? ` (pedido ${order.orderNumber})` : '';
  const lines: string[] = [`Hola, quiero hacer un pedido en ${order.businessName}${ref}:`, ''];

  let subtotal = 0;
  for (const item of order.items) {
    const lineTotal = item.price * item.quantity;
    subtotal += lineTotal;
    lines.push(`• ${item.quantity} × ${item.title} — ${formatMoney(lineTotal)}`);
    if (item.note.trim()) {
      lines.push(`   Nota: ${item.note.trim()}`);
    }
  }

  const fee = order.type === 'delivery' ? (order.deliveryFee ?? 0) : 0;

  const discount = order.discount ?? 0;

  lines.push('');
  if (fee > 0 || discount > 0) {
    lines.push(`Subtotal: ${formatMoney(subtotal)}`);
  }
  if (discount > 0) {
    lines.push(`Cupón ${order.couponCode ?? ''}: -${formatMoney(discount)}`);
  }
  if (fee > 0) {
    lines.push(`Envío: ${formatMoney(fee)}`);
  }
  lines.push(`Total: ${formatMoney(subtotal - discount + fee)}`);
  lines.push('');

  if (order.type === 'pickup') {
    lines.push('Para recoger en el local');
  } else if (order.type === 'delivery') {
    lines.push(`A domicilio: ${order.address?.trim() ?? ''}`);
  } else {
    lines.push(`En mesa: ${order.table ?? ''}`);
  }

  lines.push(`Nombre: ${order.customerName.trim()}`);

  if (order.notes?.trim()) {
    lines.push(`Comentarios: ${order.notes.trim()}`);
  }

  return lines.join('\n');
}

// Enlace de WhatsApp con el mensaje ya escrito (wa.me solo acepta dígitos con lada de país)
export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
