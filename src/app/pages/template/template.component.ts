import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { Preferences } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

interface TemplateOption {
  id: Preferences['colorTheme'];
  name: string;
  description: string;
  primary: string;
  accent: string;
}

@Component({
  selector: 'app-template',
  imports: [CommonModule],
  templateUrl: './template.component.html',
  styleUrl: './template.component.css'
})
export class TemplateComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly templates: TemplateOption[] = [
    { id: 'nexora', name: 'Nexora', description: 'Indaco e ciano', primary: '#3157dc', accent: '#22c7d5' },
    { id: 'ocean', name: 'Ocean', description: 'Blu oceano', primary: '#087ea4', accent: '#00b8d4' },
    { id: 'emerald', name: 'Emerald', description: 'Verde elegante', primary: '#16845b', accent: '#51b98c' },
    { id: 'sunset', name: 'Sunset', description: 'Arancio caldo', primary: '#e3602c', accent: '#f59e42' },
    { id: 'berry', name: 'Berry', description: 'Rosa sofisticato', primary: '#a43b76', accent: '#d764a6' },
    { id: 'royal', name: 'Royal', description: 'Viola premium', primary: '#6941c6', accent: '#9270df' },
    { id: 'graphite', name: 'Graphite', description: 'Neutro professionale', primary: '#475467', accent: '#7b8798' },
    { id: 'ruby', name: 'Ruby', description: 'Rosso deciso', primary: '#bf2f45', accent: '#e15b6e' },
    { id: 'amber', name: 'Amber', description: 'Oro caldo', primary: '#b76b00', accent: '#e9a323' }
  ];

  saving = false;
  error = '';

  currentTemplate(): Preferences['colorTheme'] {
    return this.auth.shell()?.preferences.colorTheme || 'nexora';
  }

  choose(templateId: Preferences['colorTheme']): void {
    if (this.saving || templateId === this.currentTemplate()) {
      return;
    }
    this.saving = true;
    this.error = '';
    this.api.savePreferences(this.auth.requireToken(), { color_theme: templateId }).pipe(
      finalize(() => {
        this.saving = false;
      })
    ).subscribe({
      next: (preferences) => {
        this.auth.updatePreferences(preferences);
        document.documentElement.dataset['template'] = preferences.colorTheme;
      },
      error: (err: Error) => {
        this.error = err.message || 'Aggiornamento template non riuscito.';
      }
    });
  }
}
