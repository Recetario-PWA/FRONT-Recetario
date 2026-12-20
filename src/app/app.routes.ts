import { Routes } from '@angular/router';
import { tokenGuard } from './core/guards/token-guard';
import { authenticatedGuard } from './core/guards/authenticated-guard';
import { codeGuard } from './core/guards/code-guard';

export const routes: Routes = [
  // El menú es público: cualquiera puede verlo sin iniciar sesión
  {
    path: 'recipe-detail/:id',
    loadComponent: () => import('./features/recipe-detail/recipe-detail.component').then( m => m.RecipeDetailComponent)
  },
  {
    path: 'cart',
    loadComponent: () => import('./features/cart/cart.page').then( m => m.CartPage)
  },
  {
    path: 'tabs',
    loadComponent: () => import('./shared/components/tabs/tabs.component').then( m => m.TabsComponent),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./features/tabs/home/home.component').then( m => m.HomeComponent)
      },
      {
        path: 'categories',
        loadComponent: () => import('./features/tabs/categories/categories.component').then( m => m.CategoriesComponent)
      },
      {
        path: 'categories/:id',
        loadComponent: () => import('./features/tabs/categories/category-detail.component').then( m => m.CategoryDetailComponent)
      },
      // Solo con sesión iniciada
      {
        path: 'favorites',
        canActivate: [tokenGuard],
        loadComponent: () => import('./features/tabs/favorites/favorites.component').then( m => m.FavoritesComponent)
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/tabs/dashboard/dashboard.component').then( m => m.DashboardComponent)
      }
    ]
  },
  {
    path: 'auth',
    canActivate: [authenticatedGuard],
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.page').then( m => m.LoginPage )
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register.page').then( m => m.RegisterPage)
      },
      {
        path: 'verify-code',
        canActivate: [codeGuard],
        loadComponent: () => import('./features/auth/code/code.page').then( m => m.CodePage)
      },
      {
        path: 'recovery-password',
        loadComponent: () => import('./features/auth/recovery-password/recovery-password.component').then( m => m.RecoveryPasswordComponent)
      },
      {
        path: 'email-check',
        loadComponent: () => import('./features/auth/email-check/email-check.component').then( m => m.EmailCheckComponent)
      }
    ]
  },
  {
    path: 'track',
    loadComponent: () => import('./features/track/track.page').then( m => m.TrackPage)
  },
  {
    path: 'dashboard',
    canActivate: [tokenGuard],
    children: [
      {
        path: 'coupons',
        loadComponent: () => import('./features/account/coupons.page').then( m => m.CouponsPage)
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/account/orders.page').then( m => m.OrdersPage)
      },
      {
        path: 'edit-profile',
        loadComponent: () => import('./features/dashboard/edit-profile/edit-profile.page').then( m => m.EditProfilePage)
      }
    ]
  },
  {
    path: '',
    redirectTo: 'tabs/home',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'tabs/home'
  }
];
