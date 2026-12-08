import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  registerType: 'email' | 'phone' = 'email';

  fullName = '';
  email = '';
  phone = '';
  password = '';
  confirmPassword = '';

  errorMessage = '';
  successMessage = '';
  isLoading = false;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  async onRegister() {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.fullName.trim() || !this.email.trim() || !this.password) {
      this.errorMessage = 'Lütfen gerekli alanları doldurun.';
      return;
    }

    if (this.password.length < 6) {
      this.errorMessage = 'Şifre en az 6 karakter olmalıdır.';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Şifreler birbiriyle eşleşmiyor.';
      return;
    }

    this.isLoading = true;

    try {
      await this.authService.register(
        this.fullName.trim(),
        this.email.trim(),
        this.password
      );

      this.successMessage =
        'Hesabınız başarıyla oluşturuldu! Giriş ekranına yönlendiriliyorsunuz.';

      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);

    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Kayıt sırasında bir hata oluştu.';
    } finally {
      this.isLoading = false;
    }
  }
}
