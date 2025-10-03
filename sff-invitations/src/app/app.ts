// src/app/app.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { Component, importProvidersFrom } from '@angular/core';
import { Routes } from '@angular/router';

import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard';
import { CategoriesComponent } from './pages/categories/categories';
import { ImportExportComponent } from './pages/import-export/import-export';
import { SettingsComponent } from './pages/settings/settings';
import { AssignComponent } from './pages/assign/assign'
import { LoginComponent } from './pages/login/login';
import { environment } from './environments/environments';
import { provideAuth, getAuth } from '@angular/fire/auth';

import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireDatabaseModule } from '@angular/fire/compat/database';
import { canActivate, redirectUnauthorizedTo } from '@angular/fire/auth-guard';
import { authGuard } from './auth.guard';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet></router-outlet>`
})
export class RootComponent {}

const redirectToLogin = () => redirectUnauthorizedTo(['/login']);

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    canActivate: [() => authGuard(['admin', 'editor'])],
    component: AdminDashboardComponent
  },
  {
    path: 'assign',
    canActivate: [() => authGuard(['admin'])],
    component: AssignComponent
  },
  {
    path: 'categories',
    canActivate: [() => authGuard(['admin', 'editor'])],
    component: CategoriesComponent
  },
  {
    path: 'import-export',
    canActivate: [() => authGuard(['admin'])],
    component: ImportExportComponent
  },
  {
    path: 'settings',
    canActivate: [() => authGuard(['admin'])],
    component: SettingsComponent
  },
  {
    path: '**',
    redirectTo: ''
  }
];

export const App = async () => {
  console.log('[BOOTSTRAP] App is being initialized');

  try {
    await bootstrapApplication(RootComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient(),
    provideAuth(() => getAuth()),
    importProvidersFrom(
      AngularFireModule.initializeApp(environment.firebase),
      AngularFireDatabaseModule
    )
  ]
});

    console.log('[BOOTSTRAP] App started ✅');
  } catch (error) {
    console.error('[BOOTSTRAP] Failed to start app ❌', error);
  }
};
