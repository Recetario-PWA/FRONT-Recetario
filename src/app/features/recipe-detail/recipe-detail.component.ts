import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonIcon, IonButtons, IonToolbar, IonHeader, IonFabButton, IonBackButton, IonSkeletonText, IonSpinner, AlertController, NavController, ToastController } from "@ionic/angular/standalone";
import { addIcons } from 'ionicons';
import { heart, heartOutline, timeOutline, pricetagOutline, flameOutline, warningOutline } from 'ionicons/icons';
import { take, timeout } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Recipe } from 'src/app/core/services/recipes/recipe';
import { usefavList } from 'src/app/core/stores/favoriteRecipes.store';
import { orderingAvailable } from 'src/app/core/stores/business.store';
import { MAX_QUANTITY, addToCart } from 'src/app/core/stores/cart.store';

@Component({
  selector: 'app-recipe-detail',
  templateUrl: './recipe-detail.component.html',
  styleUrls: ['./recipe-detail.component.scss'],
  standalone: true,
  imports: [IonSkeletonText, IonSpinner, IonBackButton, IonHeader, IonToolbar, IonButtons, IonIcon, CommonModule, CurrencyPipe, IonContent, IonFabButton]
})
export class RecipeDetailComponent  implements OnInit {
  recipeId!: number;
  recipe: any = {};
  ingredientsList: string[] = [];
  loadingRecipe = signal(true);

  favs = usefavList();
  isInFavList = computed(() => this.favs().includes(this.recipeId));

  // Pedido: solo si el negocio lo tiene activo y el platillo está disponible
  qty = signal(1);
  canOrder = orderingAvailable;
  readonly MAX_QUANTITY = MAX_QUANTITY;

  constructor(private alertController: AlertController, private recipeService: Recipe, private route: ActivatedRoute, private router: Router, private navCtrl: NavController, private toastCtrl: ToastController) {
    addIcons({ heart, heartOutline, timeOutline, pricetagOutline, flameOutline, warningOutline });
  }

  ngOnInit() {
    this.recipeId = +this.route.snapshot.paramMap.get('id')!;

    this.getRecipe();
  }

  // Color de la etiqueta de dieta según su nombre
  tagClass(tag: string): string {
    const key = (tag ?? '').toLowerCase();
    if (key.includes('vegan') || key.includes('vegetar')) return 'tag-green';
    if (key.includes('gluten') || key.includes('lact')) return 'tag-blue';
    if (key.includes('picante')) return 'tag-red';
    return 'tag-neutral';
  }

  changeQty(delta: number) {
    this.qty.update(q => Math.min(Math.max(q + delta, 1), MAX_QUANTITY));
  }

  async addToOrder() {
    addToCart({ id: this.recipe.id, title: this.recipe.title, price: this.recipe.price }, this.qty());

    const added = this.qty();
    this.qty.set(1);

    const toast = await this.toastCtrl.create({
      message: `${added} × ${this.recipe.title} agregado a tu pedido`,
      duration: 1800,
      position: 'top',
      mode: 'ios'
    });
    await toast.present();
  }

  openRecipe(id: number) {
    this.navCtrl.navigateForward(['/recipe-detail/', id]);
  }

  toggleFav() {
    // Sin sesión no se pueden guardar favoritos: se manda a iniciar sesión
    if (!this.recipeService.toggleFavorite(this.recipeId)) {
      this.navCtrl.navigateForward('/auth/login');
    }
  }

  getRecipe() {
    this.recipeService.getRecipe(this.recipeId).pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        if (response.result) {
          this.recipe = response.data;

          //LOS INGREDIENTES SE MUESTRAN COMO LISTA
          this.ingredientsList = (this.recipe.ingredients || '').split(',').map((i: any) => i.trim()).filter((i: string) => i !== '');

          this.loadingRecipe.set(false);
        }
      },
      error: async (error: HttpErrorResponse) => {
        if (error.status === 422) {
          const alert = await this.alertController.create({
            header: 'Error',
            message: error.error.msg || 'El platillo no existe',
            buttons: ['OK']
          });

          await alert.present();

          this.router.navigateByUrl('/tabs/home');
          return;
        }

        console.log(error);
      }
    });
  }
}
