import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonHeader, IonToolbar, IonContent, IonButtons, IonBackButton, IonRow, IonCol, IonSkeletonText, IonRefresher, IonRefresherContent, RefresherCustomEvent } from '@ionic/angular/standalone';
import { take, timeout } from 'rxjs';
import { Recipe } from 'src/app/core/services/recipes/recipe';
import { RecipeCardComponent } from '../components/recipe-card/recipe-card.component';

@Component({
  selector: 'app-category-detail',
  templateUrl: './category-detail.component.html',
  styleUrls: ['./category-detail.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonContent, IonButtons, IonBackButton, IonRow, IonCol, IonSkeletonText, IonRefresher, IonRefresherContent, RecipeCardComponent]
})
export class CategoryDetailComponent implements OnInit {
  categoryId!: number;
  categoryName = signal('Categoría');
  recipes = signal<any[]>([]);
  loading = signal(true);
  skeletons = Array(4).fill(0);

  constructor(private recipeService: Recipe, private route: ActivatedRoute) {}

  ngOnInit() {
    this.categoryId = +this.route.snapshot.paramMap.get('id')!;
    this.load();
  }

  load() {
    // Nombre de la categoría (la API de platillos solo devuelve el nombre dentro de cada platillo)
    this.recipeService.getCategories().pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        const category = (response?.data ?? []).find((c: any) => c.id === this.categoryId);
        if (category) this.categoryName.set(category.name);
      },
      error: (error) => console.log(error)
    });

    this.recipeService.getRecipesByCategory(this.categoryId).pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        this.recipes.set(Array.isArray(response?.data) ? response.data : []);
        this.loading.set(false);
      },
      error: (error) => {
        console.log(error);
        this.loading.set(false);
      }
    });
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.load();
    setTimeout(() => event.target.complete(), 800);
  }
}
