import { computed, signal } from '@angular/core';

export interface BusinessSettings {
  business_name: string;
  primary_color: string | null;
  logo_url: string | null;
  favicon_url: string | null;
  whatsapp_number: string | null;
  ordering_enabled: boolean;
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  delivery_fee: number;
  dine_in_enabled: boolean;
  tables_count: number;
}

// Configuración del negocio que viene de la API (null = aún no cargada o sin conexión)
export const businessSettings = signal<BusinessSettings | null>(null);

// Se puede pedir solo si el negocio lo activó, tiene número de WhatsApp y ofrece algún tipo de pedido
export const orderingAvailable = computed(() => {
  const s = businessSettings();
  return !!s && s.ordering_enabled && !!s.whatsapp_number && (s.pickup_enabled || s.delivery_enabled || s.dine_in_enabled);
});
