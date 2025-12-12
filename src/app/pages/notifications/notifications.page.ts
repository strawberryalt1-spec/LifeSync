import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonList, IonItem, IonLabel, IonButton } from '@ionic/angular/standalone';
import { Auth } from '../../services/auth';
import { Notification } from '../../services/notification';
import { Router } from '@angular/router';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.page.html',
  styleUrls: ['./notifications.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonList, IonItem, IonLabel, IonButton],
})
export class NotificationsPage implements OnInit {
  notifications: any[] = [];
  private storageListener: any = null;

  constructor(private auth: Auth, private notif: Notification, private router: Router) {}

  ngOnInit() {
    this.load();
    // listen for notifications changes from other windows/tabs
    this.storageListener = (e: any) => {
      const key = e?.key || e?.detail?.key || null;
      if (!key) return;
      if (key === 'notifications' || (typeof key === 'string' && key.indexOf('notifications') >= 0)) {
        this.load();
      }
    };
    window.addEventListener('storage', this.storageListener);
    window.addEventListener('lifesync:storage', this.storageListener as EventListener);
  }

  ionViewWillEnter() {
    this.load();
  }

  ngOnDestroy() {
    if (this.storageListener) window.removeEventListener('storage', this.storageListener);
  }

  private load() {
    const cur = this.auth.getCurrentUser();
    if (!cur) {
      this.router.navigate(['/login']);
      return;
    }
    this.notifications = this.notif.getNotifications(cur) || [];
  }

  remove(i: number) {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    if (this.notif.removeNotification(cur, i)) this.load();
  }

  clearAll() {
    const cur = this.auth.getCurrentUser();
    if (!cur) return;
    if (!confirm('Clear all notifications?')) return;
    this.notif.clearNotifications(cur);
    this.load();
  }

  // Notifications preserve the original text created at the action time.
}
