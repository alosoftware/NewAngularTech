import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { concatMap, finalize } from 'rxjs';
import { MenuAdminItem, MenusPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

interface MenuOrderGroup {
  key: string;
  sectionName: string;
  parentTitle: string;
  items: MenuAdminItem[];
}

@Component({
  selector: 'app-menu-order',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './menu-order.component.html',
  styleUrl: './menu-order.component.css'
})
export class MenuOrderComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  payload: MenusPayload = { items: [], sections: [], iconOptions: [] };
  loading = true;
  saving = false;
  filter = '';
  error = '';
  notice = '';

  ngOnInit(): void {
    this.load();
  }

  filteredGroups(): MenuOrderGroup[] {
    const query = this.filter.trim().toLowerCase();
    const groups = new Map<string, MenuOrderGroup>();

    for (const item of [...this.payload.items].sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title))) {
      if (query && ![item.title, item.code, item.link, item.sectionName, item.parentTitle].join(' ').toLowerCase().includes(query)) {
        continue;
      }
      const key = `${item.sectionName}::${item.parentId || 'root'}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          sectionName: item.sectionName,
          parentTitle: item.parentTitle || '',
          items: []
        });
      }
      groups.get(key)?.items.push(item);
    }

    return [...groups.values()].sort((a, b) =>
      a.sectionName.localeCompare(b.sectionName) || a.parentTitle.localeCompare(b.parentTitle)
    );
  }

  moveUp(group: MenuOrderGroup, index: number): void {
    if (this.filter.trim() || index <= 0 || this.saving) {
      return;
    }
    this.swapOrder(group.items[index], group.items[index - 1]);
  }

  moveDown(group: MenuOrderGroup, index: number): void {
    if (this.filter.trim() || index >= group.items.length - 1 || this.saving) {
      return;
    }
    this.swapOrder(group.items[index], group.items[index + 1]);
  }

  private load(): void {
    this.loading = true;
    this.api.menus(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare la struttura menu.';
      }
    });
  }

  private swapOrder(current: MenuAdminItem, other: MenuAdminItem): void {
    this.saving = true;
    this.error = '';
    this.notice = '';

    const currentDraft = { ...current, displayOrder: other.displayOrder };
    const otherDraft = { ...other, displayOrder: current.displayOrder };

    this.api.saveMenu(this.auth.requireToken(), this.toPayload(currentDraft)).pipe(
      concatMap(() => this.api.saveMenu(this.auth.requireToken(), this.toPayload(otherDraft))),
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.notice = 'Ordine menu aggiornato.';
      },
      error: (err: Error) => {
        this.error = err.message || 'Riordino menu non riuscito.';
      }
    });
  }

  private toPayload(item: MenuAdminItem): Record<string, unknown> {
    return {
      id: item.id || '',
      parentId: item.parentId || '',
      code: item.code,
      title: item.title,
      menuType: item.menuType,
      accessLevel: item.accessLevel,
      visualStyle: item.visualStyle,
      displayOrder: item.displayOrder,
      isActive: item.isActive,
      altText: item.altText,
      link: item.link,
      colorCode: item.colorCode,
      iconCode: item.iconCode,
      sectionName: item.sectionName
    };
  }
}
