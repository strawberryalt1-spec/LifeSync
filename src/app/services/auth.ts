import { Injectable } from '@angular/core';
import { Storage } from './storage';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  constructor(private storage: Storage) {}

  login(username: string, password: string): boolean {
    const users = this.storage.get('users') || {};
    if (users[username] && users[username].password === password) {
      this.storage.set('currentUser', username);
      try {
        sessionStorage.setItem('currentUser', username);
      } catch (e) {}
      return true;
    }
    return false;
  }

  signup(username: string, password: string): boolean {
    const users = this.storage.get('users') || {};
    if (!username || !password) return false;
    if (users[username]) return false; // exists
    users[username] = {
      password,
      friends: [],
      moods: {},
      status: {},
      avatar: '🙂',
    };
    this.storage.set('users', users);
    try {
      sessionStorage.setItem('currentUser', username);
    } catch (e) {}
    this.storage.set('currentUser', username);
    return true;
  }

  logout() {
    this.storage.remove('currentUser');
    try {
      sessionStorage.removeItem('currentUser');
    } catch (e) {}
  }

  getCurrentUser(): string | null {
    try {
      const s = sessionStorage.getItem('currentUser');
      if (s) return s;
    } catch (e) {}
    return this.storage.get('currentUser');
  }
}
