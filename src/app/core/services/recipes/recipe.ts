import { HttpClient, HttpParams } from '@angular/common/http';
import { currentUser } from '../../stores/auth.store';
import { Injectable } from '@angular/core';
import { Observable, take } from 'rxjs';
import { environment } from 'src/environments/environment';
import { addTofavList, removeFromfavList, setfavList, usefavList } from '../../stores/favoriteRecipes.store';

// Clave que usaba el front cuando los favoritos vivían en localStorage
const LEGACY_FAVS_KEY = 'favorites';

@Injectable({
  providedIn: 'root'
})
export class Recipe {
  private baseUrl: string;

  constructor(private http: HttpClient) {
    this.baseUrl = `${environment.apiUrlBase}recipes/`;
  }

  // Menú completo (público, no requiere sesión). Con `search` filtra en la API.
  getAllRecipes(search?: string): Observable<any> {
    const term = search?.trim();
    const params = term ? new HttpParams().set('search', term) : undefined;
    return this.http.get<any>(this.baseUrl, { params });
  }

  // Platillos de una categoría (público)
  getRecipesByCategory(categoryId: number): Observable<any> {
    return this.http.get<any>(this.baseUrl, { params: new HttpParams().set('category_id', categoryId) });
  }

  // Platillos más populares: los que más clientes tienen en favoritos (público)
  getPopular(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}popular`);
  }

  // Categorías (secciones) del menú, en el orden configurado (público)
  getCategories(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrlBase}categories`);
  }

  // Un platillo (público)
  getRecipe(id: any): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}${id}`);
  }

  // Recetas favoritas completas del usuario
  favorites(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}favorites`);
  }

  // Carga los ids de favoritos desde la API al store.
  // Si quedaban favoritos en el localStorage (versión anterior), los sube una sola vez.
  loadFavorites(): void {
    const legacy = this.readLegacyFavorites();
    const request$ = legacy.length > 0
      ? this.http.post<any>(`${this.baseUrl}favorites`, { favorites: legacy })
      : this.http.get<any>(`${this.baseUrl}favorites/ids`);

    request$.pipe(take(1)).subscribe({
      next: (response) => {
        if (response?.result) {
          setfavList(response.data);
          if (legacy.length > 0) {
            localStorage.removeItem(LEGACY_FAVS_KEY);
          }
        }
      },
      error: (error) => console.log(error)
    });
  }

  // Agrega/quita favorito con actualización optimista; si la API falla se revierte.
  // Devuelve false si no hay sesión (el menú es público, pero los favoritos requieren cuenta).
  toggleFavorite(id: number): boolean {
    if (!currentUser()) {
      return false;
    }

    const wasFav = usefavList()().includes(id);

    if (wasFav) {
      removeFromfavList(id);
    } else {
      addTofavList(id);
    }

    const request$ = wasFav
      ? this.http.delete<any>(`${this.baseUrl}favorites/${id}`)
      : this.http.post<any>(`${this.baseUrl}favorites/${id}`, {});

    request$.pipe(take(1)).subscribe({
      error: (error) => {
        console.log(error);
        if (wasFav) {
          addTofavList(id);
        } else {
          removeFromfavList(id);
        }
      }
    });

    return true;
  }

  private readLegacyFavorites(): number[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(LEGACY_FAVS_KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter(n => Number.isInteger(n)) : [];
    } catch {
      return [];
    }
  }
}
