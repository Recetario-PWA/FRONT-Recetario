import { BrandMarkComponent } from 'src/app/shared/components/brand-mark/brand-mark.component';
import { Component, computed, OnInit, signal } from '@angular/core';
import { IonHeader, IonToolbar, IonContent, IonIcon, IonSearchbar, IonThumbnail, IonAvatar, IonCol, IonRow, IonSkeletonText, IonRefresher, IonRefresherContent, RefresherCustomEvent } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { sunnyOutline, cloudOutline, moonOutline } from 'ionicons/icons';
import { RecipeCardComponent } from '../components/recipe-card/recipe-card.component';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Recipe } from 'src/app/core/services/recipes/recipe';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, switchMap, take, timeout } from 'rxjs';
import { currentUser } from 'src/app/core/stores/auth.store';
import { allRecipes } from 'src/app/core/stores/recipes.store';
import { usefavList } from 'src/app/core/stores/favoriteRecipes.store';

// Filtro activo: todo el menú, los más populares, o solo favoritos
const ALL = 'all';
const POPULAR = 'popular';
const FAVS = 'favs';

// Espera sin teclear antes de consultar la API (evita una petición por letra)
const SEARCH_DEBOUNCE_MS = 400;

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  standalone: true,
  imports: [BrandMarkComponent, 
    CommonModule,
    IonCol,
    IonRow,
    IonSearchbar,
    IonIcon,
    IonContent,
    IonToolbar,
    IonHeader,
    IonThumbnail,
    IonSkeletonText,
    IonAvatar,
    RecipeCardComponent,
    RouterModule,
    IonRefresher,
    IonRefresherContent
  ],
})
export class HomeComponent implements OnInit {
  readonly ALL = ALL;
  readonly POPULAR = POPULAR;
  readonly FAVS = FAVS;

  greeting: string = '';
  greetingIcon: string = '';
  loading = signal(true);
  skeletons = Array(4).fill(0);
  recipes = computed(() => allRecipes());
  searchBar = signal('');
  public user = computed(() => currentUser());

  filter = signal<string>(ALL);
  favs = usefavList();

  // Posición de cada platillo popular (id -> lugar), según la API: 0 es el más popular
  popularRank = signal<Map<number, number>>(new Map());

  // Resultados de la búsqueda hechos por la API (null = no hay búsqueda activa)
  searchResults = signal<any[] | null>(null);
  searching = signal(false);
  private search$ = new Subject<string>();

  filteredRecipes = computed(() => {
    // La búsqueda la resuelve la API; populares y favoritos se aplican sobre ese resultado
    let list = [...((this.searchResults() ?? this.recipes()) as any[])];
    const filter = this.filter();

    if (filter === FAVS) {
      const favIds = this.favs();
      list = list.filter(recipe => favIds.includes(recipe.id));
    } else if (filter === POPULAR) {
      const rank = this.popularRank();
      list = list
        .filter(recipe => rank.has(recipe.id))
        .sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
    }

    return list;
  });

  title = computed(() => {
    const text = this.searchBar().trim();
    const resultsCount = this.filteredRecipes().length;

    if (text && this.searching()) {
      return 'Buscando...';
    }

    if (!text) {
      const filter = this.filter();
      if (filter === ALL) return 'Nuestro menú';
      if (filter === POPULAR) return 'Los más populares';
      return 'Tus favoritos';
    } else if (resultsCount === 0) {
      return 'No hay resultados';
    } else if (resultsCount === 1) {
      return '1 resultado encontrado';
    } else {
      return `${resultsCount} resultados encontrados`;
    }
  });

  icons: Record<string, string> = {
    'femenino': 'assets/img/avatarF.png',
    'masculino': 'assets/img/avatarM.png',
    '39 tipos de gays': 'assets/img/avatarG.png'
  }

  constructor(private recipeService: Recipe) {
    addIcons({ sunnyOutline, cloudOutline, moonOutline });

    // Mientras se escribe solo se consulta la API cuando el usuario deja de teclear (debounceTime),
    // no se repite la misma búsqueda (distinctUntilChanged) y una búsqueda nueva cancela
    // la anterior en vuelo (switchMap).
    this.search$.pipe(
      debounceTime(SEARCH_DEBOUNCE_MS),
      map(term => term.trim()),
      distinctUntilChanged(),
      switchMap(term => {
        if (!term) return of<any[] | null>(null);

        this.searching.set(true);
        return this.runSearch(term);
      }),
      takeUntilDestroyed()
    ).subscribe(results => {
      this.searchResults.set(results);
      this.searching.set(false);
    });
  }

  onSearch(value: string | null | undefined) {
    const text = value ?? '';
    this.searchBar.set(text);

    // Al borrar todo se vuelve al menú completo al instante, sin esperar ni pedir nada a la API
    if (text.trim() === '') {
      this.searchResults.set(null);
      this.searching.set(false);
    }

    this.search$.next(text);
  }

  private runSearch(term: string) {
    return this.recipeService.getAllRecipes(term).pipe(
      timeout(15000),
      map(response => (Array.isArray(response?.data) ? response.data : []) as any[]),
      // Si la API falla (sin conexión, etc.) se filtra el menú ya cargado
      catchError(() => of(this.searchLocally(term)))
    );
  }

  private searchLocally(term: string): any[] {
    const normalize = (str: string) =>
      (str ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const text = normalize(term);

    return (this.recipes() as any[]).filter(recipe =>
      normalize(recipe.title).includes(text) ||
      normalize(recipe.category).includes(text) ||
      normalize(recipe.ingredients).includes(text)
    );
  }

  ngOnInit() {
    this.setGreeting();
    this.getPopular();
    this.getRecipes();
  }

  getPopular() {
    this.recipeService.getPopular().pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        const data: any[] = Array.isArray(response?.data) ? response.data : [];
        this.popularRank.set(new Map(data.map((recipe, index) => [recipe.id, index])));
      },
      error: (error) => console.log(error)
    });
  }

  setGreeting() {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
      this.greeting = 'Buenos días';
      this.greetingIcon = 'sunny-outline';
    } else if (hour >= 12 && hour < 19) {
      this.greeting = 'Buenas tardes';
      this.greetingIcon = 'cloud-outline';
    } else {
      this.greeting = 'Buenas noches';
      this.greetingIcon = 'moon-outline';
    }
  }

  getRecipes() {
    this.recipeService.getAllRecipes().pipe(timeout(15000), take(1)).subscribe({
      next: (response) => {
        const data = Array.isArray(response?.data) ? response.data : [];
        allRecipes.set(data);
        this.loading.set(false);
      },
      error: (error) => {
        // Un 404 sin cuerpo viene del modo sin conexión: ahí se conserva lo que haya en pantalla.
        if (error?.status === 404 && error?.error?.result === false) {
          allRecipes.set([]);
        } else {
          console.log(error);
        }
        this.loading.set(false);
      }
    });
  }

  getIcon(): string {
    const user = this.user();
    const genderKey = user?.gender?.toLowerCase() ?? 'default';
    return this.icons[genderKey] ?? 'https://ionicframework.com/docs/img/demos/avatar.svg';
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.getPopular();
    this.getRecipes();
    // Si había una búsqueda activa, se vuelve a pedir a la API
    const text = this.searchBar().trim();
    if (text) {
      this.runSearch(text).pipe(take(1)).subscribe(results => this.searchResults.set(results));
    }
    setTimeout(() => event.target.complete(), 800);
  }
}
