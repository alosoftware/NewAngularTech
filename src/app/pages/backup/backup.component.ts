import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { BackupPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-backup',
  imports: [CommonModule],
  templateUrl: './backup.component.html',
  styleUrl: './backup.component.css'
})
export class BackupComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  payload: BackupPayload = { databaseName: '' };
  loading = true;
  saving = false;
  error = '';
  notice = '';

  ngOnInit(): void {
    this.load();
  }

  run(): void {
    if (this.saving) {
      return;
    }
    this.saving = true;
    this.error = '';
    this.notice = '';
    this.api.runBackup(this.auth.requireToken()).pipe(
      finalize(() => this.saving = false)
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
        this.notice = payload.message || '';
      },
      error: (err: Error) => {
        this.error = err.message || 'Operazione backup non riuscita.';
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.api.backup(this.auth.requireToken()).pipe(
      finalize(() => this.loading = false)
    ).subscribe({
      next: (payload) => {
        this.payload = payload;
      },
      error: (err: Error) => {
        this.error = err.message || 'Impossibile caricare il modulo backup.';
      }
    });
  }
}
