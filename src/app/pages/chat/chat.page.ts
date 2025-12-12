import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonInput, IonButton, IonButtons } from '@ionic/angular/standalone';
import { Auth } from '../../services/auth';
import { Chat } from '../../services/chat';
import { Storage } from '../../services/storage';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.page.html',
  styleUrls: ['./chat.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonInput, IonButton, IonButtons],
})
export class ChatPage implements OnInit, OnDestroy {
  friend = '';
  current = '';
  messages: any[] = [];
  text = '';

  constructor(private route: ActivatedRoute, private router: Router, private auth: Auth, private chatService: Chat, private storage: Storage) {}

  private storageListener: any = null;

  back() {
    this.router.navigate(['/tabs/home']);
  }

  ngOnInit() {
    this.current = this.auth.getCurrentUser() || '';
    if (!this.current) {
      this.router.navigate(['/login']);
      return;
    }
    this.route.queryParamMap.subscribe(q => {
      const f = q.get('friend');
      if (f) {
        this.friend = f;
        // ensure friend is actually in current user's friends
        const users = this.storage.get('users') || {};
        const curFriends: string[] = (users[this.current] && users[this.current].friends) || [];
        if (!curFriends.includes(this.friend)) {
          alert('This user is not your friend');
          this.router.navigate(['/tabs/friends']);
          return;
        }
        this.load();
        // mark any incoming messages as seen when opening the chat
        this.chatService.markMessagesSeen(this.current, this.friend, this.current);
        this.load();
      } else {
        // if no friend specified, go back
        this.router.navigate(['/tabs/friends']);
      }
    });

    // listen for storage changes so message statuses update when other account marks messages seen
    this.storageListener = (e: any) => {
      const key = e?.key || e?.detail?.key || null;
      if (!key) return;
      if (key === 'chat' || (typeof key === 'string' && key.indexOf('chat') >= 0)) {
        // reload messages for this chat when storage changes
        this.load();
        // If there are any incoming 'sent' messages and this window is the recipient,
        // mark them as seen for this viewer if any are unseen
        try {
          const msgs = this.chatService.loadChat(this.current, this.friend) || [];
          const hasIncomingUnseen = msgs.some((m: any) => {
            const seen = (m.seenBy && m.seenBy[this.current]) || (m.status && m.status === 'seen');
            return m.sender !== this.current && !seen;
          });
          if (hasIncomingUnseen) {
            this.chatService.markMessagesSeen(this.current, this.friend, this.current);
            this.load();
          }
        } catch (err) {
          // non-fatal
        }
      }
    };
    window.addEventListener('storage', this.storageListener);
    window.addEventListener('lifesync:storage', this.storageListener as EventListener);
  }

  ngOnDestroy() {
    if (this.storageListener) {
      window.removeEventListener('storage', this.storageListener);
      window.removeEventListener('lifesync:storage', this.storageListener as EventListener);
    }
  }

  load() {
    this.messages = this.chatService.loadChat(this.current, this.friend) || [];
  }

  send() {
    const msg = this.text.trim();
    if (!msg) return;
    // Only allow sending if friend is in current user's friends
    const users = (window as any).localStorage ? JSON.parse(localStorage.getItem('users') || '{}') : {};
    const curFriends: string[] = (users[this.current] && users[this.current].friends) || [];
    if (!curFriends.includes(this.friend)) {
      alert('You can only chat with friends');
      return;
    }
    this.chatService.sendMessage(this.current, this.friend, msg);
    this.text = '';
    this.load();
  }

  removeMessage(index: number) {
    if (!confirm('Remove this message?')) return;
    const ok = this.chatService.deleteMessage(this.current, this.friend, index);
    if (ok) this.load();
  }

  clearChat() {
    if (!confirm('Clear entire chat with ' + this.friend + '?')) return;
    this.chatService.clearChat(this.current, this.friend);
    this.load();
  }
}
