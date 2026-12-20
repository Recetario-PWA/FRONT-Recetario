import { signal } from '@angular/core';

const KEY = 'order_tracking';
const MAX = 10;

function load(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((t) => typeof t === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function persist(tokens: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(tokens));
  } catch {
    // sin almacenamiento disponible: el seguimiento solo dura mientras la app esté abierta
  }
}

// Códigos de seguimiento de los pedidos hechos sin cuenta desde este dispositivo (los más nuevos primero)
export const trackedTokens = signal<string[]>(load());

export function addTrackedToken(token: string): void {
  const next = [token, ...trackedTokens().filter((t) => t !== token)].slice(0, MAX);
  trackedTokens.set(next);
  persist(next);
}

export function setTrackedTokens(tokens: string[]): void {
  trackedTokens.set(tokens);
  persist(tokens);
}
