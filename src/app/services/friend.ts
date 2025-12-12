import { Injectable } from '@angular/core';
import { Storage } from './storage';
import { Notification } from './notification';

@Injectable({
  providedIn: 'root',
})
export class Friend {
  constructor(private storage: Storage, private notification: Notification) {}

  /**
   * Normalize friendships by removing any friend entries that are not reciprocated.
   * This prevents stale or incorrect one-sided links (e.g. karl -> daniel when daniel doesn't list karl).
   */
  normalizeFriends() {
    const users = this.storage.get('users') || {};
    let changed = false;
    Object.keys(users).forEach(u => {
      const curFriends: string[] = Array.isArray(users[u].friends) ? users[u].friends : [];
      const filtered = curFriends.filter(f => {
        // keep only if friend exists and the friend also lists this user
        return users[f] && Array.isArray(users[f].friends) && users[f].friends.includes(u);
      });
      // remove duplicates and preserve order
      const unique = Array.from(new Set(filtered));
      if (JSON.stringify(unique) !== JSON.stringify(curFriends)) {
        users[u].friends = unique;
        changed = true;
      }
    });
    if (changed) this.storage.set('users', users);
    return changed;
  }

  addFriend(currentUser: string, friendUser: string): { success: boolean; message?: string } {
    const users = this.storage.get('users') || {};
    if (!users[currentUser]) return { success: false, message: 'Current user not found' };
    if (!users[friendUser]) return { success: false, message: 'Friend user does not exist' };

    // Prevent adding yourself as a friend
    if (currentUser === friendUser) return { success: false, message: 'Cannot add yourself' };

    // Implement friend-request flow: add a pending request to the recipient instead
    users[friendUser].requests = Array.isArray(users[friendUser].requests) ? users[friendUser].requests : [];
    // avoid duplicate requests
    if (users[friendUser].requests.includes(currentUser)) {
      return { success: false, message: 'Request already sent' };
    }
    users[friendUser].requests.push(currentUser);
    this.storage.set('users', users);
    return { success: true };
  }

  getRequests(username: string): string[] {
    const users = this.storage.get('users') || {};
    if (!users[username]) return [];
    return Array.isArray(users[username].requests) ? users[username].requests : [];
  }

  acceptRequest(username: string, requester: string): { success: boolean; message?: string } {
    const users = this.storage.get('users') || {};
    if (!users[username] || !users[requester]) return { success: false, message: 'User not found' };

    users[username].requests = (users[username].requests || []).filter((r: string) => r !== requester);

    users[username].friends = Array.isArray(users[username].friends) ? users[username].friends : [];
    users[requester].friends = Array.isArray(users[requester].friends) ? users[requester].friends : [];

    if (!users[username].friends.includes(requester)) users[username].friends.push(requester);
    if (!users[requester].friends.includes(username)) users[requester].friends.push(username);

    this.storage.set('users', users);
    // notify the requester that their request was accepted
    try {
      this.notification.pushFriendAccepted(requester, username);
    } catch (e) {
      // non-fatal if notifications fail
    }
    return { success: true };
  }

  rejectRequest(username: string, requester: string): { success: boolean; message?: string } {
    const users = this.storage.get('users') || {};
    if (!users[username]) return { success: false, message: 'User not found' };
    users[username].requests = (users[username].requests || []).filter((r: string) => r !== requester);
    this.storage.set('users', users);
    return { success: true };
  }

  getFriends(username: string): string[] {
    const users = this.storage.get('users') || {};
    return (users[username] && users[username].friends) || [];
  }

  unfriend(userA: string, userB: string): { success: boolean; message?: string } {
    const users = this.storage.get('users') || {};
    if (!users[userA] || !users[userB]) return { success: false, message: 'User not found' };
    users[userA].friends = (users[userA].friends || []).filter((f: string) => f !== userB);
    users[userB].friends = (users[userB].friends || []).filter((f: string) => f !== userA);
    this.storage.set('users', users);

    // Also remove notifications referencing the unfriended user
    const notifications = this.storage.get('notifications') || {};
    if (notifications[userA]) notifications[userA] = notifications[userA].filter((n: any) => n.friend !== userB);
    if (notifications[userB]) notifications[userB] = notifications[userB].filter((n: any) => n.friend !== userA);
    this.storage.set('notifications', notifications);

    return { success: true };
  }
}
