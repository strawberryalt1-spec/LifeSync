import { Injectable } from '@angular/core';
import { Storage } from './storage';

@Injectable({
  providedIn: 'root',
})
export class Chat {
  constructor(private storage: Storage) {}

  private keyFor(userA: string, userB: string) {
    return [userA, userB].sort().join('-');
  }

  loadChat(userA: string, userB: string) {
    const chat = this.storage.get('chat') || {};
    const key = this.keyFor(userA, userB);
    return chat[key] || [];
  }

  sendMessage(userA: string, userB: string, text: string) {
    if (!text || !text.trim()) return;
    const chat = this.storage.get('chat') || {};
    const key = this.keyFor(userA, userB);
    if (!chat[key]) chat[key] = [];
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    // Use per-user seenBy map so seen state is per-account
    const seenBy: any = {};
    seenBy[userA] = true; // sender has seen their own message
    chat[key].push({ sender: userA, msg: text, time: `${hh}:${mm}`, seenBy });
    this.storage.set('chat', chat);
  }

  markMessagesSeen(userA: string, userB: string, viewer: string) {
    const chat = this.storage.get('chat') || {};
    const key = this.keyFor(userA, userB);
    if (!chat[key]) return;
    let changed = false;
    for (let m of chat[key]) {
      // migrate legacy `status` to `seenBy` map when present
      if (!m.seenBy) m.seenBy = {};
      if (m.status) {
        // if status was 'seen', mark both parties as having seen it; otherwise leave sender as seen
        if (m.status === 'seen') {
          m.seenBy[userA] = true;
          m.seenBy[userB] = true;
        } else {
          // status 'sent' => sender has seen their own message
          m.seenBy[m.sender] = true;
        }
        delete m.status;
      }
      // If the message was sent by the other party and the viewer hasn't seen it yet, mark as seen for this viewer
      if (m.sender !== viewer && !m.seenBy[viewer]) {
        m.seenBy[viewer] = true;
        changed = true;
      }
    }
    if (changed) this.storage.set('chat', chat);
  }

  deleteMessage(userA: string, userB: string, index: number) {
    const chat = this.storage.get('chat') || {};
    const key = this.keyFor(userA, userB);
    if (!chat[key]) return false;
    if (index < 0 || index >= chat[key].length) return false;
    chat[key].splice(index, 1);
    this.storage.set('chat', chat);
    return true;
  }

  clearChat(userA: string, userB: string) {
    const chat = this.storage.get('chat') || {};
    const key = this.keyFor(userA, userB);
    if (chat[key]) {
      delete chat[key];
      this.storage.set('chat', chat);
    }
  }

  // Count unread messages for `owner` from `other` (messages sent by other and still 'sent')
  getUnreadCount(owner: string, other: string) {
    const chat = this.storage.get('chat') || {};
    const key = this.keyFor(owner, other);
    if (!chat[key]) return 0;
    let c = 0;
    for (const m of chat[key]) {
      // treat legacy status as seen/unsent accordingly
      const seen = (m.seenBy && m.seenBy[owner]) || (m.status && m.status === 'seen');
      if (m.sender === other && !seen) c++;
    }
    return c;
  }

  // Return a map of friend => unread count for given owner and list of friends
  getUnreadCounts(owner: string, friends: string[]) {
    const out: { [k: string]: number } = {};
    for (const f of friends || []) {
      out[f] = this.getUnreadCount(owner, f);
    }
    return out;
  }

  // Total unread for owner across all chats
  getTotalUnread(owner: string) {
    const chat = this.storage.get('chat') || {};
    let total = 0;
    for (const k of Object.keys(chat)) {
      const parts = k.split('-');
      if (!parts.includes(owner)) continue;
      for (const m of chat[k]) {
        const seen = (m.seenBy && m.seenBy[owner]) || (m.status && m.status === 'seen');
        if (m.sender !== owner && !seen) total++;
      }
    }
    return total;
  }
}
