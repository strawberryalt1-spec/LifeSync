import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonList, IonItem, IonLabel, IonButton, IonInput, IonAvatar } from '@ionic/angular/standalone';
import { Auth } from '../../services/auth';
import { Friend } from '../../services/friend';
import { Storage } from '../../services/storage';
import { Chat } from '../../services/chat';

@Component({
  selector: 'app-friends',
  templateUrl: './friends.page.html',
  styleUrls: ['./friends.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonList, IonItem, IonLabel, IonButton, IonInput, IonAvatar],
})
export class FriendsPage implements OnInit {
  friends: string[] = [];
  requests: string[] = [];
  addUsername = '';
  private storageListener: any = null;
  unread: { [k: string]: number } = {};

  constructor(private auth: Auth, private friendService: Friend, private router: Router, private storage: Storage, private chatService: Chat) {}

  ngOnInit() {
    const cur = this.auth.getCurrentUser();
    if (!cur) {
      this.router.navigate(['/login']);
      return;
    }
    this.refresh();
    // listen for users changes so friend statuses/avatars update live
    this.storageListener = (e: any) => {
      const key = e?.key || e?.detail?.key || null;
      if (!key) return;
      if (key === 'users' || (typeof key === 'string' && key.indexOf('users') >= 0)) {
        this.refresh();
      }
    };
    window.addEventListener('storage', this.storageListener);
    window.addEventListener('lifesync:storage', this.storageListener as EventListener);
  }

  ionViewWillEnter() {
    this.refresh();
  }

  refresh() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    this.friends = this.friendService.getFriends(cur) || [];
    this.requests = this.friendService.getRequests(cur) || [];
    // compute unread counts for friends
    try {
      this.unread = this.chatService.getUnreadCounts(cur, this.friends || []);
    } catch (e) {
      this.unread = {};
    }
  }

  getAvatarFor(username: string) {
    const users = this.storage.get('users') || {};
    return (users[username] && users[username].avatar) || '👤';
  }

  getStatusFor(username: string) {
    const users = this.storage.get('users') || {};
    const status = users[username] && users[username].status ? users[username].status : {};
    return { emoji: status.statusEmoji || '', text: status.statusText || '' };
  }

  ngOnDestroy() {
    if (this.storageListener) window.removeEventListener('storage', this.storageListener);
  }

  addFriend() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    if (!this.addUsername.trim()) return alert('Enter username');
    if (this.addUsername.trim() === cur) return alert('You cannot add yourself');
    const res = this.friendService.addFriend(cur, this.addUsername.trim());
    if (res.success) {
      this.addUsername = '';
      this.refresh();
      alert('Friend request sent');
    } else {
      alert(res.message || 'Failed to add friend');
    }
  }

  accept(requester: string) {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    const res = this.friendService.acceptRequest(cur, requester);
    if (res.success) {
      alert(`${requester} added as friend`);
      this.refresh();
    } else {
      alert(res.message || 'Failed to accept');
    }
  }

  reject(requester: string) {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    const res = this.friendService.rejectRequest(cur, requester);
    if (res.success) {
      this.refresh();
    } else {
      alert(res.message || 'Failed to reject');
    }
  }

  openChat(friend: string) {
    this.router.navigate(['/chat'], { queryParams: { friend } });
  }

  unfriend(friend: string) {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    if (!confirm(`Unfriend ${friend}?`)) return;
    const res = this.friendService.unfriend(cur, friend);
    if (res.success) {
      alert('Unfriended');
      this.refresh();
    } else {
      alert(res.message || 'Failed to unfriend');
    }
  }
}
