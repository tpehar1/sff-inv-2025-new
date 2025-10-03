import { Component, inject } from '@angular/core';
import { FirebaseService } from '../../services/firebase';
import { AssignService } from './assign.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../../shared/header/header';

@Component({
  selector: 'app-assign',
  templateUrl: './assign.html',
  styleUrls: ['./assign.scss'],
  standalone: true,
  imports: [FormsModule, CommonModule, HeaderComponent]
})
export class AssignComponent {
  private firebase = inject(FirebaseService);
  private assign = inject(AssignService);

  users: any[] = [];
  invitationTypes: { id: string, name: string }[] = [];
  invitations: { id: string, invitation_type_id: string, url: string }[] = [];
  assignments: { user_id: string, invitation_id: string, invitation_type_id: string }[] = [];
  isAssignedMap: Record<string, boolean> = {};
  categoryMap: Record<string, string> = {};

  selectedUser: any = null;
  showModal = false;
  userInvitations: { invitation_id: string, invitation_type_name: string, url: string }[] = [];

  constructor() {
    this.firebase.users$.subscribe(users => {
      this.users = users.map((u: any, index) => ({
        ...u,
        id: u.id || Object.keys(this.users)[index]  // ensure id fallback
      }));
      this.refreshAll();
    });
  }

  async refreshAll() {
    const [types, invitations, assigns, categories] = await Promise.all([
      this.firebase.getFromPathOnce('invitation_types'),
      this.firebase.getFromPathOnce('invitations'),
      this.assign.getAllAssignments(),
      this.firebase.getFromPathOnce('categories')
    ]);

    this.invitationTypes = Object.entries(types || {}).map(([id, val]: any) => ({ id, name: val.name || 'Untitled' }));
    this.invitations = Object.entries(invitations || {}).map(([id, val]: any) => ({ id, ...val }));
    this.assignments = assigns;

    this.categoryMap = Object.entries(categories || {}).reduce((acc, [id, val]: any) => {
      acc[id] = val.name || 'Unknown';
      return acc;
    }, {} as Record<string, string>);

    this.computeAssignedMap();
  }

  getCategoryName(categoryId: string): string {
    return this.categoryMap[categoryId] || '';
  }

  private computeAssignedMap() {
    const byUser: Record<string, Record<string, number>> = {};
    for (const a of this.assignments) {
      const { user_id, invitation_type_id } = a;
      byUser[user_id] = byUser[user_id] || {};
      byUser[user_id][invitation_type_id] = (byUser[user_id][invitation_type_id] || 0) + 1;
    }

    this.isAssignedMap = {};
    for (const user of this.users) {
      const actual = byUser[user.id] || {};
      const allMatch = this.invitationTypes.every(t => {
        const expectedCount = user[t.id] || 0;
        const actualCount = actual[t.id] || 0;
        return expectedCount === actualCount;
      });

      this.isAssignedMap[user.id] = allMatch;
    }
  }

async assignToUser(user: any) {
  await this.assign.unassignAllFromUser(user.id);

  const allAssignments = await this.assign.getAllAssignments();
  const assignedIds = new Set(allAssignments.map(a => a.invitation_id));

  for (const type of this.invitationTypes) {
    const needed = user[type.id] || 0;

    const candidates = this.invitations.filter(i => i.invitation_type_id === type.id);
    const available = candidates.filter(i => !assignedIds.has(i.id)).slice(0, needed);

    if (available.length < needed) {
      alert(`Not enough invitations for type ${type.name}`);
      await this.assign.unassignAllFromUser(user.id);
      return;
    }

    for (const invitation of available) {
      await this.assign.assignInvitationToUser(user.id, invitation.id, type.id);
      assignedIds.add(invitation.id); // 🧠 avoid reuse
    }
  }

  this.assignments = await this.assign.getAllAssignments();
  this.computeAssignedMap();
}


  async assignToAll() {
    for (const user of this.users) {
      await this.assignToUser(user);
    }
  }

  viewUserInvitations(user: any) {
    const assigned = this.assignments.filter(a => a.user_id === user.id);
    this.userInvitations = assigned.map(a => {
      const invitation = this.invitations.find(i => i.id === a.invitation_id);
      return {
        invitation_id: a.invitation_id,
        invitation_type_name: this.invitationTypes.find(t => t.id === a.invitation_type_id)?.name || '',
        url: invitation?.url || ''
      };
    });
    this.selectedUser = user;
    this.showModal = true;
  }

  closeModal() {
    this.showModal = false;
    this.selectedUser = null;
    this.userInvitations = [];
  }

  async unassignUser(user: any) {
    await this.assign.unassignAllFromUser(user.id);
    this.assignments = await this.assign.getAllAssignments();
    this.computeAssignedMap();
  }

  isFullyAssigned(user: any): boolean {
    return this.isAssignedMap[user.id];
  }
}
