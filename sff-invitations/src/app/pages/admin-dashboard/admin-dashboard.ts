// src/app/pages/admin-dashboard/admin-dashboard.component.ts

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FirebaseService } from '../../services/firebase';
import { FormsModule } from '@angular/forms';
import { getDatabase, ref, onValue } from 'firebase/database';
import { HeaderComponent } from '../../shared/header/header'

@Component({
  standalone: true,
  selector: 'app-admin-dashboard',
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.scss'],
})
export class AdminDashboardComponent {
  users: any[] = [];
  filteredUsers: any[] = [];
  filter: 'all' | 'invited' | 'not_invited' | 'rsvp_yes' | 'rsvp_no' = 'all';
  selectedUserIds = new Set<string>();
  newUserId = '';
  selectedFilter: string = 'all';


  constructor(private firebaseService: FirebaseService) {
    this.firebaseService.users$.subscribe((users) => {
      this.users = users;
      this.applyFilter();
    });
  }

  setFilter(filter: typeof this.filter) {
    this.selectedFilter = filter;
    this.filter = filter;
    this.applyFilter();
  }

setCategoryTab(categoryId: string) {
  this.activeCategoryTab = categoryId;
  this.applyFilter(); // triggers filter update
}

applyFilter() {
  let filtered = [...this.users];

  // category filter
  if (this.activeCategoryTab !== 'all') {
    filtered = filtered.filter(u => u.category_id === this.activeCategoryTab);
  }

  // invited/rsvp filter logic remains the same
  switch (this.filter) {
    case 'invited':
      filtered = filtered.filter(u => u.invited === true);
      break;
    case 'not_invited':
      filtered = filtered.filter(u => u.invited === false);
      break;
    case 'rsvp_yes':
      filtered = filtered.filter(u => u.RSVP_attendance === true);
      break;
    case 'rsvp_no':
      filtered = filtered.filter(u => u.RSVP_attendance === false);
      break;
  }

  this.filteredUsers = filtered;
}


  updateUserField(user: any, field: string, value: any) {
    const updatedUser = { ...user, [field]: value };
    this.firebaseService.updateUser(user.id, updatedUser);
  }

  deleteUser(id: string) {
    if (confirm('Delete this user?')) {
      this.firebaseService.deleteUserAndAssignments(id);
    }
  }

  addEmptyUser() {

  const id = this.newUserId.trim() || crypto.randomUUID();

  const newUser = {
    id: id, // ensure unique id
    first_name: '',
    last_name: '',
    email: '',
    invited: false,
    category_id: this.activeCategoryTab !== 'all' ? this.activeCategoryTab : '',
    RSVP_submitted: false,
    RSVP_attendance: false,
    RSVP_plusone: false,
    ...this.invitationTypes.reduce((acc, inv) => ({ ...acc, [inv.id]: 0 }), {})
  };
  this.users.push(newUser);
  this.filteredUsers = [...this.users];
  this.firebaseService.updateUser(newUser.id, newUser);
}

getCategoryColor(categoryId: string): string {
  const match = this.categories.find(cat => cat.id === categoryId);
  return match?.color || '#ffffff';
}

categories: { id: string; name: string; color: string }[] = [];
invitationTypes: { id: string, name: string }[] = [];

ngOnInit(): void {
  const db = getDatabase();

  // Load categories from Firebase
  onValue(ref(db, 'categories'), (snapshot) => {
    const data = snapshot.val();
    this.categories = data
      ? Object.entries(data).map(([id, val]: any) => ({ id, name: val.name, color: val.color }))
      : [];
  });

  // Load invitation types from Firebase
  onValue(ref(db, 'invitation_types'), (snapshot) => {
    const data = snapshot.val();
    this.invitationTypes = data
      ? Object.entries(data).map(([id, val]: any) => ({ id, name: val.name }))
      : [];
  });
}


toggleUserSelection(userId: string, checked: boolean) {
  checked ? this.selectedUserIds.add(userId) : this.selectedUserIds.delete(userId);
}

deleteSelectedUsers() {
  const toDelete = Array.from(this.selectedUserIds);
  toDelete.forEach(id => this.firebaseService.deleteUserAndAssignments(id));
  this.selectedUserIds.clear();
}

getCheckboxChecked(event: Event): boolean {
  return (event.target as HTMLInputElement)?.checked ?? false;
}

toggleSelectAll(event: Event) {
  const checked = (event.target as HTMLInputElement).checked;
  this.filteredUsers.forEach(user => {
    if (user.id) {
      checked
        ? this.selectedUserIds.add(user.id)
        : this.selectedUserIds.delete(user.id);
    }
  });
}


activeCategoryTab: string = 'all';

}
