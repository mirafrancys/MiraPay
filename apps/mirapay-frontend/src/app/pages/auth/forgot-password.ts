import { Component, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthGateway } from '../../cores/gateways/auth.gateway';
import { TranslationService } from '../../cores/services/translation.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './forgot-password.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './forgot-password.scss',
})
export class ForgotPasswordComponent {
  ts = inject(TranslationService);
  form = { email: '', newPassword: '' };
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  private authGateway = inject(AuthGateway);
  private cdr = inject(ChangeDetectorRef);

  async onSubmit() {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await firstValueFrom(this.authGateway.resetPassword(this.form.email, this.form.newPassword));
      const translated = this.ts.translate('AUTH.RESET_SUCCESS');
      this.successMessage =
        translated !== 'AUTH.RESET_SUCCESS'
          ? translated
          : 'Mot de passe réinitialisé avec succès ! Vous pouvez maintenant vous connecter.';
    } catch (error) {
      if (error instanceof Error) {
        this.errorMessage = error.message;
      } else {
        this.errorMessage = 'Une erreur est survenue';
      }
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }
}
