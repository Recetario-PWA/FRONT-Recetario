import { Component, OnInit, signal } from '@angular/core';
import { IonHeader, IonToolbar, IonContent, IonRow, IonCol, IonSkeletonText, IonRefresher, IonRefresherContent, NavController, RefresherCustomEvent } from '@ionic/angular/standalone';
import { take, timeout } from 'rxjs';
import { Recipe } from 'src/app/core/services/recipes/recipe';

interface Category {
  id: number;
  name: string;
  recipes_count: number;
  cover: string | null;
}

@Component({
  selector: 'app-categories',
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.scss'],
  standalone: true,
  imports: [IonHeader, IonToolbar, IonContent, IonRow, IonCol, IonSkeletonText, IonRefresher, IonRefresherContent]
})
export class CategoriesComponent implements OnInit {
  categories = signal<Category[]>([]);
  loading = signal(true);
  skeletons = Array(4).fill(0);

  constructor(private recipeService: Recipe, private navCtrl: NavController) {}

  ngOnInit() {
    this.getCategories();
  }

  getCategories() {
    this.recipeService.getCategories().pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        const data: Category[] = Array.isArray(response?.data) ? response.data : [];
        // Una categoría sin platillos no se muestra a los clientes
        this.categories.set(data.filter(c => c.recipes_count > 0));
        this.loading.set(false);
      },
      error: (error) => {
        console.log(error);
        this.loading.set(false);
      }
    });
  }

  openCategory(category: Category) {
    this.navCtrl.navigateForward(['/tabs/categories', category.id]);
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.getCategories();
    setTimeout(() => event.target.complete(), 800);
  }
}
