import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../../shared/header/header';
import { FirebaseService } from '../../services/firebase';
import { FormsModule } from '@angular/forms';
import {
  getDatabase,
  ref,
  onValue,
  set,
  remove,
  get,
  child
} from 'firebase/database';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';


@Component({
  standalone: true,
  selector: 'app-settings',
  imports: [CommonModule, HeaderComponent, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.scss'
})
export class SettingsComponent implements OnInit {
  logoUrl: string | null = null;
  ticketUrl: string | null = null;
  sponsors: { id: string; name: string; typeId: string; logoUrl: string; url: string }[] = [];
  newSponsor = { name: '', typeId: '', logoUrl: '', url:'' };
  selectedLogoFile: File | null = null;
  sponsorTypes: { id: string; name: string; order: number; }[] = [];
  newSponsorTypeName = '';
  selectedSponsorTypeIdToDelete: string = '';
  authUsers: any[] = [];
  showAddModal = false;
  newUser = {
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'editor' as 'admin' | 'editor'
  };
  RSVP_enabled: boolean = false;
  RSVP_due_date: string = '';
  RSVP_text_bos: string = '';
  RSVP_text_eng: string = '';

  

  async ngOnInit() {
  await this.firebase.getSponsorTypes(types => {
    this.sponsorTypes = types;
  });

  await this.firebase.getSponsors(list => {
    this.sponsors = list;
  });

  const rsvp = await this.firebase.getFromPathOnce('RSVP');
  if (rsvp) {
    this.RSVP_enabled = rsvp.RSVP_enabled ?? false;
    this.RSVP_due_date = rsvp.RSVP_due_date ?? '';
    this.RSVP_text_bos = rsvp.RSVP_text_bos ?? '';
    this.RSVP_text_eng = rsvp.RSVP_text_eng ?? '';
  }

  await this.loadAuthUsers();
}

  constructor(public firebase: FirebaseService) {
  this.firebase.getAppLogoUrl().then(url => this.logoUrl = url);
  this.firebase.getAppTicketUrl().then(url => this.ticketUrl = url);
  this.firebase.getSponsors((s) => this.sponsors = s);
} 

async onFileSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  const url = await this.firebase.uploadLogo(file);
  this.logoUrl = url;
  await this.firebase.setAppLogoUrl(url);
}

async onFileSelectedTicket(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  const url = await this.firebase.uploadTicketImg(file);
  this.ticketUrl = url;
  await this.firebase.setAppTicketImgUrl(url);
}

async onSponsorLogoSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  this.selectedLogoFile = file;
}

async addSponsor() {
  if (!this.newSponsor.name || !this.newSponsor.typeId || !this.selectedLogoFile || !this.newSponsor.url) return;
  const logoUrl = await this.firebase.uploadSponsorLogo(this.selectedLogoFile);
  await this.firebase.addSponsor({ ...this.newSponsor, logoUrl });
  this.newSponsor = { name: '', typeId: '', logoUrl: '', url: '' };
  this.selectedLogoFile = null;
}

getSponsorTypes(callback: (types: { id: string; name: string }[]) => void) {
  const db = getDatabase();
  const refType = ref(db, 'sponsorTypes');
  onValue(refType, (snapshot) => {
    const data = snapshot.val();
    const types = data
      ? Object.entries(data).map(([id, val]: any) => ({
          id,
          name: val.name
        }))
      : [];
    callback(types);
  });
}

async addSponsorType(name: string) {
  const db = getDatabase();
  const id = crypto.randomUUID();
  await set(ref(db, `sponsorTypes/${id}`), { name });
}

async addNewSponsorType() {
  if (!this.newSponsorTypeName.trim()) return;
  this.firebase.addSponsorType(this.newSponsorTypeName.trim());
  this.newSponsorTypeName = '';
}


getSponsorTypeName(typeId: string): string {
  if (!typeId || !this.sponsorTypes) return 'Unknown1';
  const match = this.sponsorTypes.find(t => t.id === typeId);
  return match?.name || 'Unknown2';
}

async updateSponsorTypeOrder(typeId: string, order: number) {
  const db = getDatabase();
  await set(ref(db, `sponsorTypes/${typeId}/order`), order);
}

async deleteSponsorType(typeId: string) {
  if (!typeId || !confirm('Are you sure you want to delete this sponsor type and all associated sponsors?')) return;

  const db = getDatabase();

  // 1. Delete the sponsor type
  await remove(ref(db, `sponsorTypes/${typeId}`));

  // 2. Get all sponsors
  const snapshot = await get(child(ref(db), 'sponsors'));
  const data = snapshot.exists() ? snapshot.val() : {};

  // 3. Find and delete sponsors with this type
  for (const sponsorId in data) {
    if (data[sponsorId].typeId === typeId) {
      await remove(ref(db, `sponsors/${sponsorId}`));
    }
  }
}

//authentication users crud
  async loadAuthUsers() {
    const raw = await this.firebase.getFromPathOnce('authUsers');
    this.authUsers = raw
      ? Object.entries(raw).map(([id, val]: any) => ({ id, ...val }))
      : [];
  }

  async addUser() {
    const { email, password, first_name, last_name, role } = this.newUser;
    if (!email || !password || !first_name || !last_name) return;

    await this.firebase.createAuthUser(email, password, first_name, last_name, role);
    this.newUser = { email: '', password: '', first_name: '', last_name: '', role: 'editor' };
    this.showAddModal = false;
    await this.loadAuthUsers();
  }

  async deleteUser(uid: string) {
    if (!confirm('Delete this user?')) return;
    await this.firebase.deleteAuthUser(uid);
    await this.loadAuthUsers();
  }

  openAddUserModal() {
    this.showAddModal = true;
  }

  closeModal() {
    this.showAddModal = false;
    this.newUser = { email: '', password: '', first_name: '', last_name: '', role: 'editor' };
  }

  
async saveRSVPSettings() {
  await this.firebase.setAppRSVPSettings({
    RSVP_enabled: this.RSVP_enabled,
    RSVP_due_date: this.RSVP_due_date,
    RSVP_text_bos: this.RSVP_text_bos,
    RSVP_text_eng: this.RSVP_text_eng
  });
  alert('RSVP settings saved.');
}

}
