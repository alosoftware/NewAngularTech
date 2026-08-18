import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DashboardData } from '../../core/models/portal.models';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  data: DashboardData | null = null;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.api.dashboard(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (data) => {
        this.data = data;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare la dashboard.';
      }
    });
  }

  routeFromPhp(href: string): string {
    if (href.includes('calendario')) {
      return '/calendario';
    }
    if (href.includes('organizzazioni')) {
      return '/organizzazioni';
    }
    if (href.includes('admin-users')) {
      return '/admin-users';
    }
    return '/dashboard';
  }
}
