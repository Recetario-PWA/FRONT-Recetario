import { computed, signal } from '@angular/core';

export interface CartItem {
  id: number;
  title: string;
  price: number;
  quantity: number;
  note: string;
}

const CART_KEY = 'cart';
const TABLE_KEY = 'table';
export const MAX_QUANTITY = 20;

function loadCart(): CartItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(i => Number.isInteger(i?.id) && typeof i?.title === 'string' && Number.isFinite(i?.price) && Number.isInteger(i?.quantity))
      .map(i => ({
        id: i.id,
        title: i.title,
        price: i.price,
        quantity: Math.min(Math.max(i.quantity, 1), MAX_QUANTITY),
        note: typeof i.note === 'string' ? i.note : '',
      }));
  } catch {
    return [];
  }
}

// El carrito vive en el dispositivo: no hace falta cuenta para pedir
const items = signal<CartItem[]>(loadCart());

function persist() {
  localStorage.setItem(CART_KEY, JSON.stringify(items()));
}

export const cartItems = items.asReadonly();
export const cartCount = computed(() => items().reduce((sum, i) => sum + i.quantity, 0));
export const cartSubtotal = computed(() => items().reduce((sum, i) => sum + i.price * i.quantity, 0));

export function addToCart(recipe: { id: number; title: string; price: number }, quantity = 1) {
  items.update(current => {
    const existing = current.find(i => i.id === recipe.id);

    if (existing) {
      return current.map(i => i.id === recipe.id
        ? { ...i, price: recipe.price, quantity: Math.min(i.quantity + quantity, MAX_QUANTITY) }
        : i);
    }

    return [...current, { id: recipe.id, title: recipe.title, price: recipe.price, quantity: Math.min(quantity, MAX_QUANTITY), note: '' }];
  });
  persist();
}

export function setCartQuantity(id: number, quantity: number) {
  if (quantity <= 0) {
    removeFromCart(id);
    return;
  }

  items.update(current => current.map(i => i.id === id ? { ...i, quantity: Math.min(quantity, MAX_QUANTITY) } : i));
  persist();
}

export function setCartNote(id: number, note: string) {
  items.update(current => current.map(i => i.id === id ? { ...i, note: note.slice(0, 120) } : i));
  persist();
}

// Actualiza precio/nombre con los datos vigentes del menú
export function refreshCartItem(id: number, data: { title: string; price: number }) {
  items.update(current => current.map(i => i.id === id ? { ...i, title: data.title, price: data.price } : i));
  persist();
}

export function removeFromCart(id: number) {
  items.update(current => current.filter(i => i.id !== id));
  persist();
}

export function clearCart() {
  items.set([]);
  localStorage.removeItem(CART_KEY);
}

// Mesa del cliente, cuando entra escaneando el QR de una mesa (?mesa=5)
function loadTable(): number | null {
  const value = Number(sessionStorage.getItem(TABLE_KEY));
  return Number.isInteger(value) && value > 0 ? value : null;
}

export const tableNumber = signal<number | null>(loadTable());

export function setTableNumber(table: number | null) {
  tableNumber.set(table);
  if (table) {
    sessionStorage.setItem(TABLE_KEY, String(table));
  } else {
    sessionStorage.removeItem(TABLE_KEY);
  }
}
