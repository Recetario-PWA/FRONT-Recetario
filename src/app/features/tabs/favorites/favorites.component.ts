import { Component, computed, effect, OnInit, signal } from '@angular/core';
import { IonHeader, IonToolbar, IonButtons, IonBackButton, IonItem, IonLabel, IonIcon, IonText, IonAvatar, IonGrid, IonSearchbar, IonContent, IonRow, IonCol, IonCard, IonSkeletonText, IonThumbnail, IonRefresher, IonRefresherContent, RefresherCustomEvent } from "@ionic/angular/standalone";
import { RecipeCardComponent } from "../components/recipe-card/recipe-card.component";
import { Recipe } from 'src/app/core/services/recipes/recipe';
import { usefavList } from 'src/app/core/stores/favoriteRecipes.store';
import { take, timeout } from 'rxjs';

@Component({
  selector: 'app-favorites',
  templateUrl: './favorites.component.html',
  styleUrls: ['./favorites.component.scss'],
  standalone: true,
  imports: [IonSkeletonText, IonCard, IonCol, IonRow, IonSearchbar, IonRefresher, IonRefresherContent, IonGrid, IonAvatar, IonText, IonIcon, IonLabel, IonItem, IonBackButton, IonButtons, IonToolbar, IonHeader, IonContent, RecipeCardComponent, IonThumbnail]
})
export class FavoritesComponent  implements OnInit {
  loading = signal(true);
  skeletons = Array(6).fill(0);
  favRecipes = usefavList();
  recipes = signal<any[]>([]);
  searchBar = signal('');

  filteredRecipes = computed(() => {
    const normalize = (str: string) => 
      str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    const text = normalize(this.searchBar().trim());
    const allRecipes = this.recipes() as any[];
    
    if (!text) return allRecipes;

    return allRecipes.filter(recipe => normalize(recipe.title).includes(text));
  });

  private firstRun = true;

  constructor(private recipeService: Recipe) {
    // Refresca la lista cuando cambian los favoritos (ej. al quitar uno desde esta pantalla).
    // La carga inicial la hace ngOnInit, que consulta la API directamente.
    effect(() => {
      const ids = this.favRecipes();

      if (this.firstRun) {
        this.firstRun = false;
        return;
      }

      if (ids.length === 0) {
        this.recipes.set([]);
        this.loading.set(false);
        return;
      }

      this.getFavorites();
    })
  }

  ngOnInit() {
    this.getFavorites();
  }

  getFavorites() {
    this.recipeService.favorites().pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        if (response.result) {
          this.recipes.set(response.data);
          this.loading.set(false);
        }
      },
      error: (error) => {
        this.recipes.set([]);
        this.loading.set(false);
        console.log(error);
      }
    });
  }

  handleRefresh(event: RefresherCustomEvent) {
    setTimeout(() => {
      this.getFavorites();
      event.target.complete();
    }, 2000);
  }
}
