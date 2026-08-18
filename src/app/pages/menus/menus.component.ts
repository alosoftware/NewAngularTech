import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MenuAdminItem, MenuAdminSection, MenusPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-menus',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './menus.component.html',
  styleUrl: './menus.component.css'
})
export class MenusComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    id: [''],
    code: ['', Validators.required],
    title: ['', Validators.required],
    menuType: ['FIRST_LEVEL'],
    parentId: [''],
    accessLevel: ['AUTHENTICATED'],
    visualStyle: ['ICON'],
    iconCode: ['circle'],
    colorCode: [''],
    displayOrder: [0],
    link: ['#'],
    altText: [''],
    sectionName: [''],
    isActive: [true]
  });

  payload: MenusPayload = { items: [], sections: [], iconOptions: [] };
  filter = '';
  loading = true;
  saving = false;
  error = '';
  modalOpen = false;
  sectionIconsOpen = false;
  sectionDraft: MenuAdminSection[] = [];

  ngOnInit(): void {
    this.load();
  }

  filteredItems(): MenuAdminItem[] {
    const query = this.filter.trim().toLowerCase();
    const rows = [...this.payload.items].sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
    if (!query) {
      return rows;
    }
    return rows.filter((item) =>
      [item.title, item.code, item.link, item.parentTitle, item.menuType, item.accessLevel].join(' ').toLowerCase().includes(query)
    );
  }

  parentOptions(): MenuAdminItem[] {
    const currentId = this.form.value.id || '';
    return this.payload.items
      .filter((item) => item.id !== currentId)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  openNew(): void {
    this.form.reset({
      id: '',
      code: '',
      title: '',
      menuType: 'FIRST_LEVEL',
      parentId: '',
      accessLevel: 'AUTHENTICATED',
      visualStyle: 'ICON',
      iconCode: 'circle',
      colorCode: '',
      displayOrder: 0,
      link: '#',
      altText: '',
      sectionName: this.payload.sections[0]?.name || 'Amministra',
      isActive: true
    });
    this.modalOpen = true;
  }

  openEdit(item: MenuAdminItem): void {
    this.form.reset({
      id: item.id || '',
      code: item.code,
      title: item.title,
      menuType: item.menuType,
      parentId: item.parentId,
      accessLevel: item.accessLevel,
      visualStyle: item.visualStyle,
      iconCode: item.iconCode || 'circle',
      colorCode: item.colorCode || '',
      displayOrder: item.displayOrder,
      link: item.link,
      altText: item.altText,
      sectionName: item.sectionName,
      isActive: item.isActive
    });
    this.modalOpen = true;
  }

  openSectionIcons(): void {
    this.sectionDraft = this.payload.sections
      .map((section) => ({ ...section }))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    this.sectionIconsOpen = true;
  }

  save(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.error = '';
    this.api.saveMenu(this.auth.requireToken(), this.form.getRawValue()).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.modalOpen = false;
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio menu non riuscito.';
      }
    });
  }

  deleteCurrent(): void {
    const id = this.form.value.id || '';
    if (!id || this.saving) {
      return;
    }
    if (typeof window !== 'undefined' && !window.confirm('La voce menu verrà eliminata definitivamente. Continuare?')) {
      return;
    }

    this.saving = true;
    this.error = '';
    this.api.deleteMenu(this.auth.requireToken(), id).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.modalOpen = false;
      },
      error: (err: Error) => {
        this.error = err.message || 'Eliminazione menu non riuscita.';
      }
    });
  }

  saveSectionIcons(): void {
    if (this.saving) {
      return;
    }
    this.saving = true;
    this.error = '';
    const sectionIcons = this.sectionDraft.reduce<Record<string, string>>((acc, section) => {
      acc[section.id] = section.icon || 'circle';
      return acc;
    }, {});
    this.api.saveSectionIcons(this.auth.requireToken(), sectionIcons).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.sectionIconsOpen = false;
      },
      error: (err: Error) => {
        this.error = err.message || 'Salvataggio icone sezione non riuscito.';
      }
    });
  }

  iconPath(iconCode: string): string {
    const rawCode = (iconCode || 'circle').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const code = rawCode === 'menu'
      ? 'list'
      : rawCode === 'mail'
        ? 'envelope'
        : rawCode === 'users'
          ? 'people'
          : rawCode === 'sort'
            ? 'sort-down'
        : rawCode === 'building'
          ? 'buildings'
          : rawCode === 'shield'
            ? 'shield-check'
            : rawCode === 'info'
              ? 'info-circle'
              : rawCode;
    return `assets/vendor/bootstrap-icons/icons/${code || 'circle'}.svg`;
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
        this.error = err.message || 'Impossibile caricare i menu.';
      }
    });
  }
}
