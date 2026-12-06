
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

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

  constructor(private router: Router) {}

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
      const users = JSON.parse(
        localStorage.getItem('masa_users') || '[]'
      );

      const existingUser = users.find(
        (user: { email: string }) =>
          user.email.toLowerCase() === this.email.trim().toLowerCase()
      );

      if (existingUser) {
        this.errorMessage = 'Bu e-posta adresi zaten kayıtlı.';
        return;
      }

      users.push({
        fullName: this.fullName.trim(),
        email: this.email.trim(),
        password: this.password
      });

      localStorage.setItem('masa_users', JSON.stringify(users));

      this.successMessage = 'Hesabınız başarıyla oluşturuldu! Giriş ekranına yönlendiriliyorsunuz.';

      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);

    } catch {
      this.errorMessage = 'Kayıt sırasında bir hata oluştu.';
    } finally {
      this.isLoading = false;
    }
  }
}
