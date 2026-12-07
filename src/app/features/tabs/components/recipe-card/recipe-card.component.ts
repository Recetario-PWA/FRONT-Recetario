import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, computed, Input, OnInit } from '@angular/core';
import { IonCard, IonItem, IonLabel, IonText, IonIcon, IonImg, IonThumbnail, IonButton, NavController } from "@ionic/angular/standalone";
import { addIcons } from 'ionicons';
import { timeOutline, heart, heartOutline } from 'ionicons/icons';
import { Recipe } from 'src/app/core/services/recipes/recipe';
import { usefavList } from 'src/app/core/stores/favoriteRecipes.store';

@Component({
  selector: 'app-recipe-card',
  templateUrl: './recipe-card.component.html',
  styleUrls: ['./recipe-card.component.scss'],
  standalone: true,
  imports: [CommonModule, CurrencyPipe, IonButton, IonImg, IonIcon, IonText, IonLabel, IonItem, IonCard, IonThumbnail]
})
export class RecipeCardComponent  implements OnInit {
  @Input() recipe_id!: number;
  @Input() title!: string;
  @Input() price: number = 0;
  @Input() category: string = '';
  @Input() cooking_time!: string;
  @Input() image_url!: string;
  @Input() available: boolean = true;

  favs = usefavList();
  isInFavList = computed(() => this.favs().includes(this.recipe_id));

  constructor(private navCtrl: NavController, private recipeService: Recipe) {
    addIcons({ timeOutline, heart, heartOutline });
  }

  toggleFav() {
    // Sin sesión no se pueden guardar favoritos: se manda a iniciar sesión
    if (!this.recipeService.toggleFavorite(this.recipe_id)) {
      this.navCtrl.navigateForward('/auth/login');
    }
  }

  ngOnInit() {
  }

  goToDetails() {
    this.navCtrl.navigateForward(['/recipe-detail/', this.recipe_id]);
  }
}
