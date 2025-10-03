// src/app/pages/login/login.component.ts
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FirebaseService } from '../../services/firebase';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-wrapper">
      <div class="login-card">
        <img src="assets/logo.png" alt="Logo" class="logo" />
        <h1 class="app-title">Sarajevo Film Festival</h1>
        <h2 class="subtitle">Invitations System</h2>
        <form (ngSubmit)="login()" class="login-form">
          <input [(ngModel)]="email" name="email" type="email" placeholder="Email" required />
          <input [(ngModel)]="password" name="password" type="password" placeholder="Password" required />
          <button type="submit">Login</button>
        </form>
        <div *ngIf="error" class="error">{{ error }}</div>
      </div>
    </div>
  `,
  styles: [`
  *{
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  }
    .login-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
      background: linear-gradient(145deg, #2a2d34, #1e1f26);
    }
    .login-card {
      background: white;
      padding: 2rem;
      border-radius: 8px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
      text-align: center;
      width: 350px;
    }
    .logo {
      height: 60px;
      margin-bottom: 1rem;
    }
    .app-title {
      font-size: 1.5rem;
      margin: 0;
    }
    .subtitle {
      font-size: 1rem;
      color: #777;
      margin-bottom: 2rem;
    }
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    input {
      padding: 0.6rem;
      font-size: 1rem;
      border: 1px solid #ccc;
      border-radius: 4px;
    }
    button {
      padding: 0.6rem;
      font-size: 1rem;
      background-color: #20232a;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
    button:hover {
      background-color: #3a3f4b;
    }
    .error {
      color: red;
      margin-top: 1rem;
    }
  `]
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';

  constructor(private firebase: FirebaseService, private router: Router) {}

  async login() {
    try {
      await this.firebase.login(this.email, this.password);
      this.router.navigate(['/']);
    } catch (err: any) {
      this.error = err.message || 'Login failed';
    }
  }
}
