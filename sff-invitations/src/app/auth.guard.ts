// src/app/guards/auth.guard.ts
import { inject } from '@angular/core';
import { FirebaseService } from './services/firebase';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

export async function authGuard(allowedRoles: ('admin' | 'editor')[]): Promise<boolean> {
  const firebase = inject(FirebaseService);
  const router = inject(Router);

  await firebase.waitForAuthInit();
  const user = firebase.auth.currentUser;
  if (!user) return router.navigateByUrl('/login').then(() => false);

  const profile = await firebase.getFromPathOnce(`authUsers/${user.uid}`);
  if (!profile || !allowedRoles.includes(profile.role)) {
    return router.navigateByUrl('/login').then(() => false);
  }

  return true;
}