
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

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

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  async onLogin() {
    this.errorMessage = '';

    if (!this.email.trim() || !this.password.trim()) {
      this.errorMessage = 'E-posta ve şifre alanlarını doldurun.';
      return;
    }

    this.isLoading = true;

    try {
      await this.authService.login(
        this.email.trim(),
        this.password
      );

      await this.router.navigate(['/today']);
    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Giriş başarısız. Lütfen tekrar deneyin.';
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
