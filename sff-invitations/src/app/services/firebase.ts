// src/app/services/firebase.service.ts

import { Injectable } from '@angular/core';
import {
  getDatabase,
  ref,
  onValue,
  set,
  remove,
  get,
  child,
  Database
} from 'firebase/database';
import { initializeApp } from 'firebase/app';
import { environment } from '../environments/environments';
import { BehaviorSubject } from 'rxjs';
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, Auth, User
} from 'firebase/auth';

import { createUserWithEmailAndPassword } from 'firebase/auth';

import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private app = initializeApp(environment.firebase);
  public auth: Auth = getAuth(this.app);
  private db: Database = getDatabase(this.app);
  private usersRef = ref(this.db, 'users');

  public users$ = new BehaviorSubject<any[]>([]);


  
  public currentUser$ = new BehaviorSubject<any | null>(null);

  private authInitialized = false;
private authInitPromise = new Promise<void>((resolve) => {
  onAuthStateChanged(this.auth, user => {
    this.currentUser$.next(user);
    this.authInitialized = true;
    resolve();
  });
});

async waitForAuthInit(): Promise<void> {
  if (this.authInitialized) return;
  return this.authInitPromise;
}

  constructor() {
    onValue(this.usersRef, (snapshot) => {
      const data = snapshot.val();
      console.log('[DEBUG] Firebase snapshot:', data);

      const formatted = data
        ? Object.entries(data).map(([key, val]) => ({
        ...(typeof val === 'object' && val !== null ? val : {}),
        id: key  // ✅ force override at the end
      }))
        : [];

      this.users$.next(formatted);
    });

    onAuthStateChanged(this.auth, user => this.currentUser$.next(user));
  }

  async updateUser(userId: string, updates: any) {
    await set(ref(this.db, `users/${userId}`), updates);
  }

  async deleteUser(userId: string) {
    await remove(ref(this.db, `users/${userId}`));
  }

  async getUsersOnce() {
    const snapshot = await get(child(ref(this.db), 'users'));
    return snapshot.exists() ? snapshot.val() : null;
  }

  // --- CATEGORY METHODS ---

// --- Category Methods ---
getCategories(callback: (categories: { id: string; name: string; color: string }[]) => void) {
  const refCat = ref(this.db, 'categories');
  onValue(refCat, (snapshot) => {
    const data = snapshot.val();
    const categories = data
      ? Object.entries(data).map(([key, val]: any) => ({
          id: key,
          name: val?.name || '',
          color: val?.color || '#cccccc' // ← fallback to default color
        }))
      : [];
    callback(categories);
  });
}
async addCategory(id:string, name: string, color: string) {
  const newRef = ref(this.db, `categories/${id}`);
  await set(newRef, { name, color });
}

async updateCategory(id: string, name: string, color: string) {
  await set(ref(this.db, `categories/${id}`), { name, color });
}


async deleteCategory(id: string) {
  await remove(ref(this.db, `categories/${id}`));
  const snapshot = await get(child(ref(this.db), 'users'));
  const users = snapshot.val();
  for (const key in users) {
    if (users[key].category_id === id) {
      await set(ref(this.db, `users/${key}/category_id`), '');
    }
  }
}

async uploadLogo(file: File): Promise<string> {
  const storage = getStorage();
  const logoRef = storageRef(storage, 'branding/logo.png');
  await uploadBytes(logoRef, file);
  return await getDownloadURL(logoRef);
}

async uploadTicketImg(file: File): Promise<string> {
  const storage = getStorage();
  const ticketRef = storageRef(storage, 'branding/ticket.png');
  await uploadBytes(ticketRef, file);
  return await getDownloadURL(ticketRef);
}

async setAppLogoUrl(url: string) {
  const db = getDatabase();
  await set(ref(db, 'branding/logoUrl'), url);
}

async setAppTicketImgUrl(url: string) {
  const db = getDatabase();
  await set(ref(db, 'branding/ticketUrl'), url);
}

async getAppLogoUrl(): Promise<string | null> {
  const db = getDatabase();
  const snapshot = await get(child(ref(db), 'branding/logoUrl'));
  return snapshot.exists() ? snapshot.val() : null;
}

async getAppTicketUrl(): Promise<string | null> {
  const db = getDatabase();
  const snapshot = await get(child(ref(db), 'branding/ticketUrl'));
  return snapshot.exists() ? snapshot.val() : null;
}

async addSponsor(sponsor: { name: string; typeId: string; logoUrl: string }) {
  const db = getDatabase();
  const id = crypto.randomUUID();
  await set(ref(db, `sponsors/${id}`), sponsor);
}

async updateSponsor(id: string, sponsor: { name: string; type: string; logoUrl: string }) {
  const db = getDatabase();
  await set(ref(db, `sponsors/${id}`), sponsor);
}

async deleteSponsor(id: string) {
  const db = getDatabase();
  await remove(ref(db, `sponsors/${id}`));
}

getSponsors(callback: (list: any[]) => void) {
  const db = getDatabase();
  const sponsorsRef = ref(db, 'sponsors');
  onValue(sponsorsRef, (snapshot) => {
    const data = snapshot.val();
    const sponsors = data
      ? Object.entries(data).map(([id, val]: any) => ({
          id,
          name: val.name,
          typeId: val.typeId,
          logoUrl: val.logoUrl,
          url: val.url
        }))
      : [];
    callback(sponsors);
  });
}

async uploadSponsorLogo(file: File): Promise<string> {
  const storage = getStorage();
  const id = crypto.randomUUID();
  const refPath = storageRef(storage, `sponsors/${id}.png`);
  await uploadBytes(refPath, file);
  return await getDownloadURL(refPath);
}

getSponsorTypes(callback: (types: { id: string; name: string; order: number }[]) => void) {
  const db = getDatabase();
  const refType = ref(db, 'sponsorTypes');
  onValue(refType, (snapshot) => {
    const data = snapshot.val();
    const types = data
      ? Object.entries(data).map(([id, val]: any) => ({
          id,
          name: val.name,
          order: val.order ?? 0 // fallback to 0 if missing
        })).sort((a, b) => a.order - b.order)
      : [];
    callback(types);
  });
}

async addSponsorType(name: string) {
  const db = getDatabase();
  const id = crypto.randomUUID();
  await set(ref(db, `sponsorTypes/${id}`), { name });
}

async getFromPathOnce(path: string): Promise<any | null> {
  const snapshot = await get(child(ref(this.db), path));
  return snapshot.exists() ? snapshot.val() : null;
}

//LOGIN
async login(email: string, password: string) {
  const result = await signInWithEmailAndPassword(this.auth, email, password);
  this.currentUser$.next(result.user);
}

async logout() {
  await signOut(this.auth);
  this.currentUser$.next(null);
}

isAuthenticated(): boolean {
  return !!this.auth.currentUser;
}

async addAppUser(email: string, password: string, first_name: string, last_name: string, role: 'admin' | 'editor') {
  const credential = await createUserWithEmailAndPassword(this.auth, email, password);
  const uid = credential.user.uid;

  const profile = { first_name, last_name, role };
  await set(ref(this.db, `authUsers/${uid}`), profile);
}

async createAuthUser(email: string, password: string, firstName: string, lastName: string, role: 'admin' | 'editor') {
    const credential = await createUserWithEmailAndPassword(this.auth, email, password);
    const uid = credential.user.uid;
    const profile = { email, first_name: firstName, last_name: lastName, role };
    await set(ref(this.db, `authUsers/${uid}`), profile);
  }

  async deleteAuthUser(uid: string): Promise<void> {
    await remove(ref(this.db, `authUsers/${uid}`));
  }

  async deleteUserAndAssignments(userId: string): Promise<void> {
  // 1. Remove the user
  await remove(ref(this.db, `users/${userId}`));

  // 2. Remove their assignments
  const assignsSnap = await get(child(ref(this.db), 'assigns'));
  const assigns = assignsSnap.exists() ? assignsSnap.val() : {};

  for (const key in assigns) {
    if (assigns[key].user_id === userId) {
      await remove(ref(this.db, `assigns/${key}`));
    }
  }
}

async setAppRSVPSettings(data: {
  RSVP_enabled: boolean,
  RSVP_due_date: string,
  RSVP_text_bos: string,
  RSVP_text_eng: string
}) {
  await set(ref(this.db, 'RSVP'), data);
}


}
