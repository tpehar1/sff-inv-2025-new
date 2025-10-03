import { Injectable } from '@angular/core';
import {
  getDatabase,
  ref,
  get,
  set,
  remove,
  child,
  Database
} from 'firebase/database';
import { environment } from '../../environments/environments';
import { initializeApp } from 'firebase/app';

@Injectable({ providedIn: 'root' })
export class AssignService {
  private app = initializeApp(environment.firebase);
  private db: Database = getDatabase(this.app);

  async getAllAssignments(): Promise<{ user_id: string, invitation_id: string, invitation_type_id: string }[]> {
    const snapshot = await get(child(ref(this.db), 'assigns'));
    const data = snapshot.exists() ? snapshot.val() : {};
    return Object.entries(data).map(([id, val]: any) => ({
      user_id: val.user_id,
      invitation_id: val.invitation_id,
      invitation_type_id: val.invitation_type_id
    }));
  }

  async assignInvitationToUser(userId: string, invitationId: string, invitationTypeId: string): Promise<void> {
    const assignId = `${invitationId}_${userId}`;
    const newRef = ref(this.db, `assigns/${assignId}`);
    await set(newRef, {
      user_id: userId,
      invitation_id: invitationId,
      invitation_type_id: invitationTypeId,
      assignedAt: Date.now()
    });
  }

  async unassignAllFromUser(userId: string): Promise<void> {
    const snapshot = await get(child(ref(this.db), 'assigns'));
    if (!snapshot.exists()) return;

    const assigns = snapshot.val();
    for (const key in assigns) {
      if (assigns[key].user_id === userId) {
        await remove(ref(this.db, `assigns/${key}`));
      }
    }
  }

  async isInvitationAssigned(invitationId: string): Promise<boolean> {
    const snapshot = await get(child(ref(this.db), 'assigns'));
    if (!snapshot.exists()) return false;

    const assigns = snapshot.val();
    return Object.values(assigns).some((a: any) => a.invitation_id === invitationId);
  }
}
