import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-privacy',
  imports: [CommonModule],
  templateUrl: './privacy.component.html',
  styleUrl: './privacy.component.css'
})
export class PrivacyComponent {
  private readonly auth = inject(AuthService);

  readonly siteName = computed(() => this.auth.shell()?.settings.siteName || 'NewTech');
  readonly companyName = computed(() => this.auth.shell()?.settings.companyName || 'NewTech');
}
