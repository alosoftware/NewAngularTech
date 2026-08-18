import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { HistoryItem, HistoryPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-history',
  imports: [CommonModule, FormsModule],
  templateUrl: './history.component.html',
  styleUrl: './history.component.css'
})
export class HistoryComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  payload: HistoryPayload = { items: [] };
  filter = '';
  loading = true;
  saving = false;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  filteredItems(): HistoryItem[] {
    const query = this.filter.trim().toLowerCase();
    if (!query) {
      return this.payload.items;
    }
    return this.payload.items.filter((item) =>
      [item.pageTitle, item.fullUrl].join(' ').toLowerCase().includes(query)
    );
  }

  clear(): void {
    if (this.saving) {
      return;
    }
    this.saving = true;
    this.error = '';
    this.api.clearHistory(this.auth.requireToken()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Cancellazione cronologia non riuscita.';
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.api.history(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare la cronologia.';
      }
    });
  }
}
