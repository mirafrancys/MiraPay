import { Component, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthGateway } from '../../cores/gateways/auth.gateway';
import { TranslationService } from '../../cores/services/translation.service';
import { IUser } from '@mirapay/shared-models';

import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register.scss'
})
export class RegisterComponent {
  ts = inject(TranslationService);
  user: Partial<IUser> = {
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    phoneNumber: '',
    address: '',
    city: '',
    country: ''
  };
  
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  private authGateway = inject(AuthGateway);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  async onSubmit() {
    this.isLoading = true;
    this.errorMessage = '';
    
    const payload = { ...this.user };

    try {
      await firstValueFrom(this.authGateway.register(payload));
      this.successMessage = "Compte créé avec succès ! Vous pouvez maintenant vous connecter.";
    } catch (error) {
      if (error instanceof Error) {
        this.errorMessage = error.message;
      } else {
        this.errorMessage = 'An error occurred';
      }
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }
}
