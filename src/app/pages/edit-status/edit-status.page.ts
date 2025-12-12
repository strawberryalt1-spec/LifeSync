import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonInput } from '@ionic/angular/standalone';
import { Storage } from '../../services/storage';
import { Auth } from '../../services/auth';
import { Notification } from '../../services/notification';

@Component({
  selector: 'app-edit-status',
  templateUrl: './edit-status.page.html',
  styleUrls: ['./edit-status.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonButton, IonInput],
})
export class EditStatusPage implements OnInit {
  // expanded status options (sleeping, gaming, music, exercise, food, coffee, relax, art, reading, music note, rest, beach)
  emojis = ['😴','🎮','🎧','🏃','🍔','☕','🧘‍♀️','🎨','📚','🎵','🛌','🏖️'];
  selected = '';
  text = '';

  constructor(private storage: Storage, private auth: Auth, private notif: Notification, private router: Router) {}

  back() {
    this.router.navigate(['/tabs/home']);
  }

  ngOnInit() {
    const cur = this.auth.getCurrentUser();
    if (!cur) {
      this.router.navigate(['/login']);
      return;
    }
    const users = this.storage.get('users') || {};
    // load current saved status (not moods)
    if (users[cur] && users[cur].status) {
      this.selected = users[cur].status.statusEmoji || '';
      this.text = users[cur].status.statusText || '';
    }
  }

  todayKey() {
    const d = new Date();
    const YYYY = d.getFullYear();
    const MM = String(d.getMonth() + 1).padStart(2, '0');
    const DD = String(d.getDate()).padStart(2, '0');
    return `${YYYY}-${MM}-${DD}`;
  }

  save() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    if (!this.selected) {
      alert('Choose an emoji');
      return;
    }
    const users = this.storage.get('users') || {};
    if (!users[cur]) users[cur] = { password: '', friends: [], moods: {}, status: {} };
    users[cur].status = { statusEmoji: this.selected, statusText: this.text };
    this.storage.set('users', users);
    this.notif.pushStatusNotification(cur, this.selected, this.text || '');
    alert('Status saved');
    this.router.navigate(['/tabs/home']);
  }
}
