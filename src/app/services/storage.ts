import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class Storage {
  constructor() {
    this.ensureDefaults();
  }

  private ensureDefaults() {
    // Ensure the exact localStorage structure specified in the task (include daniel for friend examples)
    const users = this.get('users');
    // If users are missing but we have a recent snapshot, restore from it
    const snapshot = this.get('lifesync_snapshot');
    if (!users && snapshot && snapshot.users) {
      // restore snapshot keys
      if (snapshot.users) this.set('users', snapshot.users);
      if (snapshot.chat) this.set('chat', snapshot.chat);
      if (snapshot.notifications) this.set('notifications', snapshot.notifications);
      if (snapshot.theme) this.set('theme', snapshot.theme);
    }

    if (!this.get('users')) {
      const defaultUsers = {
        justine: {
          password: 'justine123',
          friends: ['karl', 'daniel'],
          moods: {},
          status: {},
          avatar: '🦊',
        },
        karl: {
          password: 'karl123',
          friends: ['justine'],
          moods: {},
          status: {},
          avatar: '🐱',
        },
        daniel: {
          password: 'daniel123',
          friends: ['justine'],
          moods: {},
          status: {},
          avatar: '🧑',
        },
      };
      this.set('users', defaultUsers);
    }

    // Do not set currentUser automatically — session starts empty until login

    if (!this.get('chat')) {
      const defaultChat = {
        'justine-karl': [],
        'justine-daniel': [],
      };
      this.set('chat', defaultChat);
    }

    if (!this.get('notifications')) {
      const defaultNotifications = {
        justine: [],
        karl: [],
        daniel: [],
      };
      this.set('notifications', defaultNotifications);
    }

    if (!this.get('theme')) {
      this.set('theme', 'light');
    }
  }

  get(key: string): any {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : null;
      // For these mutable collections, return a Proxy that auto-saves on mutation
      if (parsed && (key === 'chat' || key === 'notifications' || key === 'users')) {
        return this.createAutoSaveProxy(key, parsed);
      }
      return parsed;
    } catch (e) {
      console.error('storage.get parse error', e);
      return null;
    }
  }

  private createAutoSaveProxy(key: string, obj: any) {
    const self = this;
    function wrap(target: any) {
      if (target && typeof target === 'object') {
        return new Proxy(target, handler);
      }
      return target;
    }

    const handler: ProxyHandler<any> = {
      get(target, prop, receiver) {
        const val = Reflect.get(target, prop, receiver);
        // wrap nested objects/arrays so deep mutations also trigger saves
        return wrap(val);
      },
      set(target, prop, value, receiver) {
        const ok = Reflect.set(target, prop, value, receiver);
        try {
          // Persist the full object after the mutation
          // Use this.set to ensure snapshot is maintained
          self.set(key, obj);
        } catch (e) {
          console.error('autosave proxy set error', e);
        }
        return ok;
      },
      deleteProperty(target, prop) {
        const ok = Reflect.deleteProperty(target, prop);
        try {
          self.set(key, obj);
        } catch (e) {
          console.error('autosave proxy delete error', e);
        }
        return ok;
      },
    };

    return wrap(obj);
  }

  set(key: string, value: any) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      // maintain an automatic snapshot of important app data so state persists reliably
      try {
        const users = key === 'users' ? value : this.get('users');
        const chat = key === 'chat' ? value : this.get('chat');
        const notifications = key === 'notifications' ? value : this.get('notifications');
        const theme = key === 'theme' ? value : this.get('theme');
        const snap = { users: users || null, chat: chat || null, notifications: notifications || null, theme: theme || null, savedAt: new Date().toISOString() };
        localStorage.setItem('lifesync_snapshot', JSON.stringify(snap));
      } catch (e) {
        // non-fatal
      }
      // dispatch an in-window event so same-window listeners can react immediately
      try {
        const ev = new CustomEvent('lifesync:storage', { detail: { key, value } });
        window.dispatchEvent(ev);
      } catch (e) {
        // ignore
      }
    } catch (e) {
      console.error('storage.set error', e);
    }
  }

  remove(key: string) {
    localStorage.removeItem(key);
  }
}
