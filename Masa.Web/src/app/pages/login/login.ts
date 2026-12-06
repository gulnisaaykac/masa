
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  email = '';
  password = '';

  forgotMode = false;
  resetEmail = '';
  resetMessage = '';
  errorMessage = '';

  isLoading = false;

  constructor(private router: Router) {}

  async onLogin() {
    this.errorMessage = '';

    if (!this.email.trim() || !this.password.trim()) {
      this.errorMessage = 'E-posta ve şifre alanlarını doldurun.';
      return;
    }

    this.isLoading = true;

    try {
      // Geçici yerel giriş: Backend hazır olana kadar kullanılır.
      sessionStorage.setItem('token', 'masa-demo-token');
      sessionStorage.setItem('email', this.email.trim());

      await this.router.navigate(['/today']);
    } catch {
      this.errorMessage = 'Giriş ekranından çıkılamadı.';
    } finally {
      this.isLoading = false;
    }
  }

  openForgotPassword() {
    this.forgotMode = true;
    this.resetEmail = this.email;
    this.resetMessage = '';
    this.errorMessage = '';
  }

  closeForgotPassword() {
    this.forgotMode = false;
    this.resetMessage = '';
    this.errorMessage = '';
  }

  sendResetLink() {
    if (!this.resetEmail.trim()) {
      this.resetMessage = 'Lütfen e-posta adresinizi girin.';
      return;
    }

    this.resetMessage =
      'Şifre yenileme özelliği henüz kullanıma açılmadı.';
  }
}
