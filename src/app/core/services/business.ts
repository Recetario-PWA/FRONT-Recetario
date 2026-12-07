import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { take } from 'rxjs';
import { environment } from 'src/environments/environment';
import { businessSettings } from '../stores/business.store';

@Injectable({
  providedIn: 'root'
})
export class Business {
  constructor(private http: HttpClient) {}

  // Carga la configuración pública del negocio (WhatsApp, tipos de pedido, envío, mesas)
  load(): void {
    this.http.get<any>(`${environment.apiUrlBase}settings`).pipe(take(1)).subscribe({
      next: (response) => {
        if (response?.result && response.data) {
          businessSettings.set(response.data);
        }
      },
      error: (error) => console.log(error)
    });
  }
}
