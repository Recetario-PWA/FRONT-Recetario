import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { businessSettings } from 'src/app/core/stores/business.store';

/**
 * Marca del negocio: logo y nombre que configuró el dueño en su panel.
 * - mode="hero": para las pantallas de acceso. Muestra el logo (o, sin logo, la insignia con el icono) y el nombre.
 * - mode="bar": una fila compacta (logo o inicial + nombre) para el encabezado de Inicio.
 */
@Component({
  selector: 'app-brand-mark',
  standalone: true,
  imports: [IonIcon],
  styleUrls: ['./brand-mark.component.scss'],
  template: `
    @if (mode() === 'hero') {
      @if (settings()?.logo_url; as logo) {
        <img class="brand-logo-hero" [src]="logo" [alt]="settings()?.business_name || 'Logo'" />
      } @else {
        <div class="app-badge"><ion-icon [name]="icon()"></ion-icon></div>
      }
      @if (settings()?.business_name; as name) {
        <span class="brand-name-chip">{{ name }}</span>
      }
    } @else {
      @if (settings(); as s) {
        <div class="brand-bar">
          @if (s.logo_url) {
            <img class="brand-logo-bar" [src]="s.logo_url" [alt]="s.business_name" />
          } @else {
            <span class="brand-initial" aria-hidden="true">{{ initial() }}</span>
          }
          <span class="brand-name-bar">{{ s.business_name }}</span>
        </div>
      }
    }
  `,
})
export class BrandMarkComponent {
  mode = input<'hero' | 'bar'>('hero');
  /** Icono de la insignia cuando el negocio aún no tiene logo (solo en mode="hero"). */
  icon = input('restaurant-outline');

  settings = businessSettings;
  initial = () => (businessSettings()?.business_name ?? '?').trim().charAt(0).toUpperCase() || '?';
}
