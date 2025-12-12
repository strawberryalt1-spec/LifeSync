import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonGrid,
  IonRow,
  IonCol,
  IonButton,
  IonInput,
} from '@ionic/angular/standalone';
import { Storage } from '../../services/storage';
import { Auth } from '../../services/auth';
import { Notification } from '../../services/notification';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonGrid, IonRow, IonCol, IonButton, IonInput],
})
export class HomePage implements OnInit {
  days: number[] = [];
  monthLabel = '';
  selectedDate: string | null = null;
  showPicker = false;
  selectedEmoji = '';
  note = '';
  currentStatusEmoji = '';
  currentStatusText = '';

  // calendar moods (only these 5 appear in the calendar picker)
  moodEmojis = ['😭', '😢', '😀', '😐', '😡'];

  // available statuses (many categories)
  statusEmojis = ['😴','🎮','🎧','🏃','🍔','☕','🧘‍♀️','🎨','📚','🎵','🛌','🏖️'];

  // currently-displayed month/year (month is 0-based)
  displayedYear = 0;
  displayedMonth = 0;

  constructor(private storage: Storage, private auth: Auth, private notif: Notification, private router: Router) {}

  private storageListener: any = null;

  ngOnInit() {
    const now = new Date();
    this.displayedYear = now.getFullYear();
    this.displayedMonth = now.getMonth();
    this.buildMonth();
    this.loadCurrentStatus();
    // listen for users changes so current status updates live if changed elsewhere
    this.storageListener = (e: any) => {
      const key = e?.key || e?.detail?.key || null;
      if (!key) return;
      if (key === 'users' || (typeof key === 'string' && key.indexOf('users') >= 0)) {
        this.loadCurrentStatus();
      }
    };
    window.addEventListener('storage', this.storageListener);
    window.addEventListener('lifesync:storage', this.storageListener as EventListener);
  }

  ionViewWillEnter() {
    // guard: redirect to login if not authenticated
    const cur = this.auth.getCurrentUser();
    if (!cur) {
      this.router.navigate(['/login']);
    }
    // refresh current status display whenever the page becomes active
    this.loadCurrentStatus();
  }

  buildMonth(year?: number, month?: number) {
    const y = typeof year === 'number' ? year : this.displayedYear;
    const m = typeof month === 'number' ? month : this.displayedMonth;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    this.days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const labelDate = new Date(y, m, 1);
    this.monthLabel = labelDate.toLocaleString(undefined, { month: 'long', year: 'numeric' });
  }

  openPicker(day: number) {
    const year = this.displayedYear;
    const month = String(this.displayedMonth + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    this.selectedDate = `${year}-${month}-${dayStr}`;
    const users = this.storage.get('users') || {};
    const cur = this.auth.getCurrentUser();
    if (cur && users[cur] && users[cur].moods && users[cur].moods[this.selectedDate]) {
      this.selectedEmoji = users[cur].moods[this.selectedDate].statusEmoji || '';
      this.note = users[cur].moods[this.selectedDate].statusText || '';
    } else {
      this.selectedEmoji = '';
      this.note = '';
    }
    this.showPicker = true;
  }

  prevMonth() {
    if (this.displayedMonth === 0) {
      this.displayedMonth = 11;
      this.displayedYear -= 1;
    } else {
      this.displayedMonth -= 1;
    }
    this.buildMonth();
  }

  nextMonth() {
    if (this.displayedMonth === 11) {
      this.displayedMonth = 0;
      this.displayedYear += 1;
    } else {
      this.displayedMonth += 1;
    }
    this.buildMonth();
  }

  getMoodForDay(day: number): string {
    const year = this.displayedYear;
    const month = String(this.displayedMonth + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const key = `${year}-${month}-${dayStr}`;
    const users = this.storage.get('users') || {};
    const cur = this.auth.getCurrentUser();
    if (!cur) return '';
    const mood = users[cur] && users[cur].moods ? users[cur].moods[key] : null;
    return mood ? (mood.statusEmoji || '') : '';
  }

  saveMood() {
    if (!this.selectedDate || !this.selectedEmoji) {
      alert('Please choose an emoji');
      return;
    }
    const users = this.storage.get('users') || {};
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    if (!users[cur]) users[cur] = { password: '', friends: [], moods: {} };
    users[cur].moods = users[cur].moods || {};
    users[cur].moods[this.selectedDate] = { statusEmoji: this.selectedEmoji, statusText: this.note };
    this.storage.set('users', users);
    // include date and optional note in the notification
    this.notif.pushMoodNotification(cur, this.selectedEmoji, this.selectedDate, this.note || '');
    // update status display if setting today's mood
    this.loadCurrentStatus();
    this.showPicker = false;
  }

  loadCurrentStatus() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    const users = this.storage.get('users') || {};
    const status = users[cur] && users[cur].status ? users[cur].status : {};
    this.currentStatusEmoji = status.statusEmoji || '';
    this.currentStatusText = status.statusText || '';
  }

  goToEditStatus() {
    this.router.navigate(['/edit-status']);
  }

  ngOnDestroy() {
    if (this.storageListener) window.removeEventListener('storage', this.storageListener);
  }
}
