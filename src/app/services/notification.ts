import { Injectable } from '@angular/core';
import { Storage } from './storage';

@Injectable({
  providedIn: 'root',
})
export class Notification {
  constructor(private storage: Storage) {}

  private nowStamp() {
    const d = new Date();
    const YYYY = d.getFullYear();
    const MM = String(d.getMonth() + 1).padStart(2, '0');
    const DD = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${YYYY}-${MM}-${DD} ${hh}:${mm}`;
  }

  pushMoodNotification(user: string, emoji: string, dateKey?: string, note?: string) {
    const users = this.storage.get('users') || {};
    const notifications = this.storage.get('notifications') || {};
    // For each user who has 'user' as friend, push a notification to them
    Object.keys(users).forEach(u => {
      const friends: string[] = users[u].friends || [];
      const actorFriends: string[] = users[user] && users[user].friends ? users[user].friends : [];
      // send notification if recipient lists actor as friend OR actor lists recipient as friend
      if (friends.includes(user) || actorFriends.includes(u)) {
        if (!notifications[u]) notifications[u] = [];
        const friendName = this.capitalize(user);
        const datePart = dateKey ? ` on ${dateKey}` : '';
        const notePart = note ? ` — ${note}` : '';
        notifications[u].push({ friend: user, text: `${friendName} set mood ${emoji}${datePart}${notePart}`, time: this.nowStamp(), date: dateKey || null, note: note || '' });
      }
    });
    this.storage.set('notifications', notifications);
  }

  pushStatusNotification(user: string, emoji: string, text: string) {
    const users = this.storage.get('users') || {};
    const notifications = this.storage.get('notifications') || {};
    Object.keys(users).forEach(u => {
      const friends: string[] = users[u].friends || [];
      const actorFriends: string[] = users[user] && users[user].friends ? users[user].friends : [];
      if (friends.includes(user) || actorFriends.includes(u)) {
        if (!notifications[u]) notifications[u] = [];
        const friendName = this.capitalize(user);
        const statusText = text ? ` ${text}` : '';
        notifications[u].push({ friend: user, text: `${friendName} updated status ${emoji}${statusText}`, time: this.nowStamp(), date: null, note: text || '' });
      }
    });
    this.storage.set('notifications', notifications);
  }

  getNotifications(user: string) {
    const notifications = this.storage.get('notifications') || {};
    const users = this.storage.get('users') || {};
    const friends: string[] = (users[user] && users[user].friends) || [];
    const list = notifications[user] || [];
    // Only show events from friends
    return list.filter((n: any) => friends.includes(n.friend));
  }

  removeNotification(user: string, index: number) {
    const notifications = this.storage.get('notifications') || {};
    if (!notifications[user]) return false;
    notifications[user].splice(index, 1);
    this.storage.set('notifications', notifications);
    return true;
  }

  clearNotifications(user: string) {
    const notifications = this.storage.get('notifications') || {};
    notifications[user] = [];
    this.storage.set('notifications', notifications);
    return true;
  }

  pushFriendAccepted(requester: string, accepter: string) {
    const notifications = this.storage.get('notifications') || {};
    if (!notifications[requester]) notifications[requester] = [];
    const friendName = this.capitalize(accepter);
    notifications[requester].push({ friend: accepter, text: `${friendName} accepted your friend request`, time: this.nowStamp(), date: null, note: '' });
    this.storage.set('notifications', notifications);
  }
  
  private capitalize(s: string) {
    if (!s) return s;
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
}
