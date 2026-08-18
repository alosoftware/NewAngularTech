import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-gdpr',
  imports: [CommonModule],
  templateUrl: './gdpr.component.html',
  styleUrl: './gdpr.component.css'
})
export class GdprComponent {
  private readonly auth = inject(AuthService);

  readonly siteName = computed(() => this.auth.shell()?.settings.siteName || 'NewTech');
}
