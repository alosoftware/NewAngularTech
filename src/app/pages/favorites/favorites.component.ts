import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { FavoriteItem, FavoritesPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { menuUrlToRoute } from '../../core/utils/menu-routing.util';

@Component({
  selector: 'app-favorites',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './favorites.component.html',
  styleUrl: './favorites.component.css'
})
export class FavoritesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  payload: FavoritesPayload = { items: [] };
  filter = '';
  loading = true;
  saving = false;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  filteredItems(): FavoriteItem[] {
    const query = this.filter.trim().toLowerCase();
    if (!query) {
      return this.payload.items;
    }
    return this.payload.items.filter((item) =>
      [item.pageTitle, item.fullUrl].join(' ').toLowerCase().includes(query)
    );
  }

  moveUp(index: number): void {
    if (index <= 0 || this.saving) {
      return;
    }
    const items = [...this.payload.items];
    [items[index - 1], items[index]] = [items[index], items[index - 1]];
    this.reorder(items);
  }

  moveDown(index: number): void {
    if (index >= this.payload.items.length - 1 || this.saving) {
      return;
    }
    const items = [...this.payload.items];
    [items[index + 1], items[index]] = [items[index], items[index + 1]];
    this.reorder(items);
  }

  remove(item: FavoriteItem): void {
    if (this.saving) {
      return;
    }
    this.saving = true;
    this.error = '';
    this.api.removeFavorite(this.auth.requireToken(), item.id).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Rimozione preferito non riuscita.';
      }
    });
  }

  toRoute(url: string): string {
    return menuUrlToRoute(url, '/dashboard');
  }

  private load(): void {
    this.loading = true;
    this.api.favorites(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare i preferiti.';
      }
    });
  }

  private reorder(items: FavoriteItem[]): void {
    this.saving = true;
    this.error = '';
    this.api.reorderFavorites(this.auth.requireToken(), items.map((item) => item.id)).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Riordino preferiti non riuscito.';
      }
    });
  }
}
