import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { LogsPayload, SystemLogItem } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-logs',
  imports: [CommonModule, FormsModule],
  templateUrl: './logs.component.html',
  styleUrl: './logs.component.css'
})
export class LogsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  payload: LogsPayload = { items: [] };
  filter = '';
  loading = true;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  filteredItems(): SystemLogItem[] {
    const query = this.filter.trim().toLowerCase();
    if (!query) {
      return this.payload.items;
    }
    return this.payload.items.filter((item) =>
      [item.referenceCode, item.level, item.eventCode, item.message, item.userId, item.requestPath]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }

  stringify(value: string): string {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value || '';
    }
  }

  private load(): void {
    this.loading = true;
    this.api.logs(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare i log di sistema.';
      }
    });
  }
}
