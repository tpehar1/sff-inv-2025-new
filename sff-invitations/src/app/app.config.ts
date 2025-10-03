import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAuth } from '@angular/fire/auth';
import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { FirebaseService } from './services/firebase';
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, Auth, User
} from 'firebase/auth';




export const appConfig: ApplicationConfig = {
  providers: [
    provideAuth(() => getAuth()),
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes), provideClientHydration(withEventReplay())
  ]

  
};


