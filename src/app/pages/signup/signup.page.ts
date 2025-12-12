import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonList,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
} from '@ionic/angular/standalone';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.page.html',
  styleUrls: ['./signup.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonList, IonItem, IonLabel, IonInput, IonButton],
})
export class SignupPage implements OnInit {
  username = '';
  password = '';
  confirm = '';

  constructor(private auth: Auth, private router: Router) {}

  ngOnInit() {}

  back() {
    this.router.navigate(['/login']);
  }

  signup() {
    if (!this.username.trim() || !this.password) {
      alert('Please enter username and password');
      return;
    }
    if (this.password !== this.confirm) {
      alert('Passwords do not match');
      return;
    }
    const ok = this.auth.signup(this.username.trim(), this.password);
    if (ok) {
      alert('Signup successful — please login');
      this.router.navigate(['/login']);
    } else {
      alert('User already exists or invalid');
    }
  }
}
