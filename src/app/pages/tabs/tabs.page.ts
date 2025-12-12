import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Chat } from '../../services/chat';
import { Friend } from '../../services/friend';
import { Notification } from '../../services/notification';
import { Storage } from '../../services/storage';
import {
  IonHeader,
  IonTitle,
  IonToolbar,
  IonTabs,
  IonTabBar,
  IonTabButton,
  IonLabel,
  IonRouterOutlet,
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-tabs',
  templateUrl: './tabs.page.html',
  styleUrls: ['./tabs.page.scss'],
  standalone: true,
  imports: [IonHeader, IonTitle, IonToolbar, CommonModule, IonTabs, IonTabBar, IonTabButton, IonLabel, IonRouterOutlet],
})
export class TabsPage {
  unreadTotal = 0;
  private prevTotal = 0;
  private storageListener: any = null;
  // per-friend previous unread counts to compute deltas
  private prevPerFriend: { [k: string]: number } = {};

  // overlay state for animated custom toast
  overlayVisible = false;
  // data for overlay
  overlayFriend: string | null = null;
  overlayName = '';
  overlayAvatar = '👤';
  overlayPreview = '';
  moreCount = 0;
  overlayTimer: any = null;

  constructor(private router: Router, public auth: Auth, private chatService: Chat, private friendService: Friend, public notifService: Notification, private storage: Storage) {
    // listen for storage and custom events to update global unread badge and show toast
    this.storageListener = (e: any) => {
      const key = e?.key || e?.detail?.key || null;
      if (!key) return;
      if (key === 'chat' || (typeof key === 'string' && key.indexOf('chat') >= 0)) {
        this.handleChatChange();
      }
    };
    window.addEventListener('storage', this.storageListener);
    window.addEventListener('lifesync:storage', this.storageListener as EventListener);
  }

  ionViewWillEnter() {
    const cur = this.auth.getCurrentUser();
    if (!cur) {
      this.router.navigate(['/login']);
    }
    this.updateUnread();
    // initialize per-friend map
    this.initPerFriend();
  }

  async updateUnread() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    const total = this.chatService.getTotalUnread(cur);
    if (total > this.prevTotal) {
      try {
        // show a generic summary overlay when multiple new messages arrive
        this.overlayFriend = null;
        this.overlayName = 'New message';
        this.overlayAvatar = '🔔';
        this.overlayPreview = `You have ${total - this.prevTotal} new message${total - this.prevTotal > 1 ? 's' : ''}`;
        this.moreCount = 0;
        this.showOverlay();
      } catch (e) {}
    }
    this.unreadTotal = total;
    this.prevTotal = total;
  }

  private initPerFriend() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    const friends = this.friendService.getFriends(cur) || [];
    this.prevPerFriend = this.chatService.getUnreadCounts(cur, friends || []);
  }

  private handleChatChange() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    const friends = this.friendService.getFriends(cur) || [];
    const currentCounts = this.chatService.getUnreadCounts(cur, friends || []);
    const deltas: Array<{ friend: string; msg?: string }> = [];
    for (const f of friends) {
      const prev = this.prevPerFriend[f] || 0;
      const now = currentCounts[f] || 0;
      if (now > prev) {
        // get the most recent messages from this friend
        try {
          const all = this.chatService.loadChat(cur, f) || [];
          // filter messages from friend that are currently unread (status 'sent')
          const incoming = all.filter((m: any) => m.sender === f && m.status === 'sent');
          const recent = incoming.slice(-1)[0];
          if (recent && recent.msg) {
            deltas.push({ friend: f, msg: recent.msg });
          } else {
            deltas.push({ friend: f });
          }
        } catch (e) {
          deltas.push({ friend: f });
        }
      }
    }
    // update prev map
    this.prevPerFriend = currentCounts;
    // refresh overall counts & UI
    this.updateUnread();
    // show overlay if deltas exist
    if (deltas.length) {
      // show most recent friend's message (first delta), include count for others
      const primary = deltas[0];
      this.overlayFriend = primary.friend;
      this.overlayName = primary.friend ? primary.friend.charAt(0).toUpperCase() + primary.friend.slice(1) : '';
      // get avatar if available
      try {
        const users = this.storage.get('users') || {};
        this.overlayAvatar = (this.overlayFriend && users[this.overlayFriend] && users[this.overlayFriend].avatar) || '👤';
      } catch (e) {
        this.overlayAvatar = '👤';
      }
      // preview text
      const raw = primary.msg || '';
      const max = 40;
      this.overlayPreview = raw.length > max ? raw.slice(0, max - 1) + '…' : raw || `New message`;
      this.moreCount = Math.max(0, deltas.length - 1);
      this.showOverlay();
    }
  }

  private showOverlay() {
    // clear existing timer
    if (this.overlayTimer) {
      clearTimeout(this.overlayTimer);
      this.overlayTimer = null;
    }
    this.overlayVisible = true;
    // play subtle sound
    try {
      this.playPing();
    } catch (e) {}
    // auto-hide after 3.2s with animation
    this.overlayTimer = setTimeout(() => {
      this.overlayVisible = false;
      this.overlayTimer = null;
      this.overlayFriend = null;
      this.overlayPreview = '';
      this.moreCount = 0;
    }, 3200);
  }

  openChat(friend?: string) {
    const target = friend || this.overlayFriend;
    if (!target) return;
    // hide overlay then navigate to chat view
    this.overlayVisible = false;
    if (this.overlayTimer) {
      clearTimeout(this.overlayTimer);
      this.overlayTimer = null;
    }
    this.router.navigate(['/chat'], { queryParams: { friend: target } });
  }

  private playPing() {
    try {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 760; // subtle high ping
      g.gain.value = 0.0015; // very quiet
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      setTimeout(() => {
        o.stop();
        try { ctx.close(); } catch (e) {}
      }, 120);
    } catch (e) {
      // ignore audio failures
    }
  }

  ngOnDestroy() {
    if (this.storageListener) {
      window.removeEventListener('storage', this.storageListener);
      window.removeEventListener('lifesync:storage', this.storageListener as EventListener);
    }
  }
}
