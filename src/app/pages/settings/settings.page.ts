import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonItem, IonLabel, IonButton } from '@ionic/angular/standalone';
import { Auth } from '../../services/auth';
import { Storage } from '../../services/storage';
import { Friend } from '../../services/friend';
import { Notification } from '../../services/notification';
import { Chat } from '../../services/chat';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonItem, IonLabel, IonButton],
})
export class SettingsPage implements OnInit {
  username = '';
  avatar = '🙂';
  // reordered so newer emojis occupy visible vacant slots in the picker
  avatarOptions = ['🙂','😀','😂','😍','🤩','🦊','🐱','🐶','🧑','🧑‍🚀','🧙‍♂️','🥳','🤖','🌟','🍀','🪄','🐼','🐵','🦉','🐯','🦄','🐸','🦁','🐺','👽'];
  showAvatarPicker = false;
  // dark mode removed; single light theme

  constructor(private auth: Auth, private storage: Storage, private router: Router) {}

  ngOnInit() {
    const cur = this.auth.getCurrentUser();
    if (!cur) {
      this.router.navigate(['/login']);
      return;
    }
    this.username = cur;
    const users = this.storage.get('users') || {};
    this.avatar = (users[cur] && users[cur].avatar) || this.avatar;
    // ensure UI is in light-only state
  }

  ionViewWillEnter() {
    // refresh username when returning to settings
    const cur = this.auth.getCurrentUser();
    if (!cur) {
      this.router.navigate(['/login']);
      return;
    }
    this.username = cur;
    const users = this.storage.get('users') || {};
    this.avatar = (users[cur] && users[cur].avatar) || this.avatar;
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  toggleTheme() {
    // no-op: dark mode removed
  }
  
  removeAccount() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    if (!confirm('Remove your account and all data? This cannot be undone.')) return;
    // remove user from users and clean references
    const users = this.storage.get('users') || {};
    delete users[cur];
    // remove from other users' friends
    Object.keys(users).forEach(u => {
      users[u].friends = (users[u].friends || []).filter((f: string) => f !== cur);
    });
    this.storage.set('users', users);

    // remove notifications for this user and references in others
    const notifications = this.storage.get('notifications') || {};
    delete notifications[cur];
    Object.keys(notifications).forEach(u => {
      notifications[u] = (notifications[u] || []).filter((n: any) => n.friend !== cur);
    });
    this.storage.set('notifications', notifications);

    // remove chats containing this user
    const chat = this.storage.get('chat') || {};
    Object.keys(chat).forEach(k => {
      const parts = k.split('-');
      if (parts.includes(cur)) delete chat[k];
    });
    this.storage.set('chat', chat);

    // clear currentUser and navigate to login
    this.auth.logout();
    alert('Account removed');
    this.router.navigate(['/login']);
  }
  
  // removed theme application methods for light-only design

  // Avatar selection
  setAvatar(a: string) {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    const users = this.storage.get('users') || {};
    if (!users[cur]) return;
    users[cur].avatar = a;
    this.storage.set('users', users);
    this.avatar = a;
    this.showAvatarPicker = false;
    alert('Avatar updated');
  }

  togglePicker() {
    this.showAvatarPicker = !this.showAvatarPicker;
  }
}
