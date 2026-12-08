import { Component, ChangeDetectorRef } from '@angular/core';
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
    private auth: AuthService,
    private cdr: ChangeDetectorRef,
  ) {}

  async onRegister() {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.fullName.trim() || !this.email.trim() || !this.password) {
      this.errorMessage = 'Lütfen gerekli alanları doldurun.';
      this.cdr.detectChanges();
      return;
    }

    if (this.password.length < 6) {
      this.errorMessage = 'Şifre en az 6 karakter olmalıdır.';
      this.cdr.detectChanges();
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Şifreler birbiriyle eşleşmiyor.';
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    try {
      await this.auth.register(
        this.fullName.trim(),
        this.email.trim(),
        this.password,
      );

      this.successMessage =
        'Hesabınız oluşturuldu. Ana sayfaya yönlendiriliyorsunuz.';
      this.cdr.detectChanges();

      setTimeout(() => {
        void this.router.navigate(['/today']);
      }, 800);
    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Kayıt sırasında bir hata oluştu.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
