import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Profile, ProfileMenuNode, ProfilesPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

interface ProfileTreeItem extends ProfileMenuNode {
  children: ProfileTreeItem[];
}

@Component({
  selector: 'app-profiles',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './profiles.component.html',
  styleUrl: './profiles.component.css'
})
export class ProfilesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    id: [''],
    code: ['', Validators.required],
    name: ['', Validators.required],
    description: [''],
    isActive: [true]
  });

  payload: ProfilesPayload = { profiles: [], menus: [] };
  filter = '';
  loading = true;
  saving = false;
  error = '';
  modalOpen = false;
  private selectedMenuIds = new Set<string>();

  ngOnInit(): void {
    this.load();
  }

  filteredProfiles(): Profile[] {
    const query = this.filter.trim().toLowerCase();
    const rows = [...this.payload.profiles].sort((a, b) => a.name.localeCompare(b.name));
    if (!query) {
      return rows;
    }
    return rows.filter((item) =>
      [item.code, item.name, item.description].join(' ').toLowerCase().includes(query)
    );
  }

  menuTree(): ProfileTreeItem[] {
    const byParent = new Map<string, ProfileTreeItem[]>();
    const nodes = this.payload.menus.map((item) => ({ ...item, children: [] as ProfileTreeItem[] }));
    for (const node of nodes) {
      const parentKey = node.parentId || 'root';
      byParent.set(parentKey, [...(byParent.get(parentKey) ?? []), node]);
    }
    for (const node of nodes) {
      node.children = [...(byParent.get(node.id) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    }
    return [...(byParent.get('root') ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
  }

  openNew(): void {
    this.form.reset({
      id: '',
      code: '',
      name: '',
      description: '',
      isActive: true
    });
    this.selectedMenuIds = new Set<string>();
    this.modalOpen = true;
  }

  openEdit(profile: Profile): void {
    this.form.reset({
      id: profile.id,
      code: profile.code || '',
      name: profile.name,
      description: profile.description || '',
      isActive: profile.isActive ?? true
    });
    this.selectedMenuIds = new Set(profile.menuIds ?? []);
    this.modalOpen = true;
  }

  toggleMenu(node: ProfileTreeItem, checked: boolean): void {
    this.setNodeSelection(node, checked);
  }

  isMenuSelected(id: string): boolean {
    return this.selectedMenuIds.has(id);
  }

  save(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.error = '';
    const profile: Profile = {
      ...this.form.getRawValue(),
      menuIds: [...this.selectedMenuIds]
    };
    this.api.saveProfile(this.auth.requireToken(), profile).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.modalOpen = false;
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio profilo non riuscito.';
      }
    });
  }

  private setNodeSelection(node: ProfileTreeItem, checked: boolean): void {
    if (checked) {
      this.selectedMenuIds.add(node.id);
    } else {
      this.selectedMenuIds.delete(node.id);
    }
    for (const child of node.children) {
      this.setNodeSelection(child, checked);
    }
  }

  private load(): void {
    this.loading = true;
    this.api.profiles(this.auth.requireToken()).pipe(
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare i profili.';
      }
    });
  }
}
