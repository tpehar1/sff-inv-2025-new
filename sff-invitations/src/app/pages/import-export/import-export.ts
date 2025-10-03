import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../../shared/header/header';
import { FirebaseService } from '../../services/firebase';
import { get, ref } from 'firebase/database';

@Component({
  selector: 'app-import-export',
  standalone: true,
  imports: [CommonModule, HeaderComponent],
  templateUrl: './import-export.html',
  styleUrls: ['./import-export.scss']
})
export class ImportExportComponent {
  dropdownOptions = ['All Users', 'RSVP Yes', 'RSVP No', 'Invited', 'Not Invited'];
  selectedOption = this.dropdownOptions[0];

  // ✅ Map of { id: name }
  invitationTypeMap: { [id: string]: string } = {};

  constructor(private firebase: FirebaseService) {
    this.loadInvitationTypes();
  }
downloadTemplate(): void {
  const baseHeaders = [
    'RSVP_attendance',
    'RSVP_plusone',
    'RSVP_submitted',
    'category_id',
    'email',
    'first_name',
    'function',
    'id',
    'invited',
    'last_name',
    'workplace'
  ];

  const invitationTypeIds = Object.keys(this.invitationTypeMap);

  const allHeaders = [...baseHeaders, ...invitationTypeIds];
  const headerLine = allHeaders.join(',');

  // Optional: one example row with empty values
  const exampleRow = allHeaders.map(() => '').join(',');

  const csv = [headerLine, exampleRow].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'user_import_template.csv';
  link.click();

  URL.revokeObjectURL(url);
}

  loadInvitationTypes(): void {
    const db = this.firebase['db'];
    const invitationRef = ref(db, 'invitation_types');

    get(invitationRef).then(snapshot => {
      const data = snapshot.val();
      this.invitationTypeMap = data
        ? Object.entries(data).reduce((acc: any, [id, val]: any) => {
            acc[id] = val.name;
            return acc;
          }, {})
        : {};
    }).catch(err => {
      console.error('❌ Failed to load invitation types:', err);
    });
  }

  addTestUser(): void {
    const testUserId = crypto.randomUUID();
    const newUser = {
      first_name: 'Arman',
      last_name: 'Stancic',
      email: 'arman.stancic@example.com',
      invited: true,
      RSVP_attendance: false,
      RSVP_submitted: false,
      RSVP_plusone: false,
      function: 'tester',
      workplace: 'SFF',
      category_id: '',
      id: testUserId,
      'c459459d-8f83-4ce2-9b76-a97870d7e4c0': 1, // example invitation type ID
      'd6983528-29d6-4674-93fc-a53e85f30df9': 2
    };

    this.firebase.updateUser(testUserId, newUser)
      .then(() => alert('✅ Test user added successfully!'))
      .catch(err => {
        console.error('❌ Failed to add test user:', err);
        alert('❌ Failed to add test user. See console.');
      });
  }

  onOptionChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    this.selectedOption = target.value;
    console.log('Dropdown changed to:', this.selectedOption);
  }

  onActionClick(): void {
    this.firebase.getUsersOnce()
      .then(data => {
        if (!data) {
          alert('No users to export.');
          return;
        }

        const users = Object.entries(data).map(([id, user]: any) => ({ id, ...user }));
        const filteredUsers = this.applyFilter(users);
        this.downloadCsv(filteredUsers);
      })
      .catch(err => {
        console.error('Export failed:', err);
        alert('Export failed. See console for details.');
      });
  }

  applyFilter(users: any[]): any[] {
    return users.filter(u => {
      const attendance = u.RSVP_attendance === 'true' || u.RSVP_attendance === true;
      const invited = u.invited === 'true' || u.invited === true;

      switch (this.selectedOption) {
        case 'RSVP Yes':
          return attendance === true;
        case 'RSVP No':
          return attendance === false;
        case 'Invited':
          return invited === true;
        case 'Not Invited':
          return invited === false;
        case 'All Users':
        default:
          return true;
      }
    });
  }

  downloadCsv(users: any[]): void {
  const baseHeaders = [
    'RSVP_attendance',
    'RSVP_plusone',
    'RSVP_submitted',
    'category_id',
    'email',
    'first_name',
    'function',
    'id',
    'invited',
    'last_name',
    'workplace'
  ];

  const invitationTypeIds = Object.keys(this.invitationTypeMap); // use IDs only

  const allHeaders = [...baseHeaders, ...invitationTypeIds]; // IDs will appear in CSV

  const csv = [
    allHeaders.join(','),
    ...users.map(user => {
      const baseData = baseHeaders.map(h =>
        `"${(user[h] ?? '').toString().replace(/"/g, '""')}"`
      );

      const inviteData = invitationTypeIds.map(id =>
        `"${user[id] ?? 0}"`
      );

      return [...baseData, ...inviteData].join(',');
    })
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `exported_users_${this.selectedOption.replace(/ /g, '_')}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

  onFileSelected(event: any): void {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = async () => {
    const text = reader.result as string;
    const lines = text
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.length > 0); // remove empty lines

    if (lines.length < 2) {
      alert('❌ CSV must contain at least headers and one user row.');
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim());
    const baseHeaders = [
      'RSVP_attendance',
      'RSVP_plusone',
      'RSVP_submitted',
      'category_id',
      'email',
      'first_name',
      'function',
      'id',
      'invited',
      'last_name',
      'workplace'
    ];

    const knownInvitationTypeIds = Object.keys(this.invitationTypeMap);
    const csvInvitationIds = headers.filter(h => !baseHeaders.includes(h));

    const unknownColumns = csvInvitationIds.filter(id => !knownInvitationTypeIds.includes(id));
    if (unknownColumns.length > 0) {
      alert(`❌ The following invitation type IDs are not recognized:\n${unknownColumns.join(', ')}`);
      return;
    }

    const missingColumns = knownInvitationTypeIds.filter(id => !csvInvitationIds.includes(id));
    if (missingColumns.length > 0) {
      alert(`❌ Missing invitation type IDs in CSV:\n${missingColumns.join(', ')}`);
      return;
    }

    const userRows = lines.slice(1);
    const users = userRows
      .map(line => {
        const values = line.split(',').map(v => v.trim());
        if (values.length !== headers.length) return null;

        const user: any = {};
        headers.forEach((key, i) => {
          let value: any = values[i];

          if (['RSVP_attendance', 'RSVP_plusone', 'RSVP_submitted', 'invited'].includes(key)) {
            value = value === 'true';
          }

          if (knownInvitationTypeIds.includes(key)) {
            const parsed = parseInt(value);
            user[key] = isNaN(parsed) ? 0 : parsed;
          } else {
            user[key] = value;
          }
        });

        // ✅ Ignore rows missing core fields or rows that just repeat header names
        if (!user.id || user.id.toLowerCase() === 'id') return null;
        if (!user.first_name && !user.email) return null;

        return user;
      })
      .filter(u => u !== null);

    if (users.length === 0) {
      alert('❌ No valid users found in CSV.');
      return;
    }

    for (const user of users) {
      try {
        await this.firebase.updateUser(user.id, user);
        console.log(`✅ Imported: ${user.first_name} (${user.email})`);
      } catch (err) {
        console.error(`❌ Failed to import user ${user.email || user.id}`, err);
      }
    }

    alert(`✅ Successfully imported ${users.length} user(s).`);
  };

  reader.readAsText(file);
}

  triggerFileInput(): void {
    const input = document.getElementById('fileInput') as HTMLInputElement;
    if (input) {
      input.click();
    }
  }
}
