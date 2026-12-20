import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { take } from 'rxjs';
import { environment } from 'src/environments/environment';
import { businessSettings } from '../stores/business.store';
import { applyBranding, applyCachedBranding } from '../utils/branding';

@Injectable({
  providedIn: 'root'
})
export class Business {
  constructor(private http: HttpClient) {
    // Colores y favicon de la última visita, mientras llega la configuración
    applyCachedBranding();
  }

  // Carga la configuración pública del negocio (WhatsApp, tipos de pedido, envío, mesas)
  load(): void {
    this.http.get<any>(`${environment.apiUrlBase}settings`).pipe(take(1)).subscribe({
      next: (response) => {
        if (response?.result && response.data) {
          businessSettings.set(response.data);
          applyBranding(response.data);
        }
      },
      error: (error) => console.log(error)
    });
  }
}
