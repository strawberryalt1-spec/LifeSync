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
import { Storage } from '../../services/storage';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonList, IonItem, IonLabel, IonInput, IonButton],
})
export class LoginPage implements OnInit {
  username = '';
  password = '';

  constructor(private auth: Auth, private router: Router, private storage: Storage) {}

  ngOnInit() {
    const cur = this.auth.getCurrentUser();
    if (cur) {
      this.router.navigate(['/tabs']);
    }
  }

  login() {
    if (this.auth.login(this.username.trim(), this.password)) {
      this.router.navigate(['/tabs']);
    } else {
      alert('Invalid username or password');
    }
  }

  goToSignup() {
    this.router.navigate(['/signup']);
  }
}
