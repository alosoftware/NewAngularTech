import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProfilePayload, TotpSetupPayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { AuthSettingsComponent } from './auth-settings.component';
import { TotpManagerComponent } from '../../shared/totp-manager/totp-manager.component';
import { By } from '@angular/platform-browser';

describe('AuthSettingsComponent TOTP', () => {
  let fixture: ComponentFixture<AuthSettingsComponent>;
  let component: AuthSettingsComponent;
  let api: jasmine.SpyObj<ApiService>;

  const profile: ProfilePayload = {
    id: '1', email: 'utente@example.test', firstName: 'Mario', lastName: 'Rossi', phone: '',
    loginMethod: 'PASSWORD', totpReady: false, roleName: 'Utente', fullName: 'Mario Rossi', initials: 'MR'
  };

  beforeEach(async () => {
    api = jasmine.createSpyObj<ApiService>('ApiService', [
      'profile', 'saveProfileLoginMethod', 'beginTotpSetup', 'confirmTotpSetup', 'disableTotp'
    ]);
    api.profile.and.returnValue(of(profile));
    const auth = jasmine.createSpyObj<AuthService>('AuthService', ['requireToken']);
    auth.requireToken.and.returnValue('session-token');

    await TestBed.configureTestingModule({
      imports: [AuthSettingsComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AuthSettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('mostra il pulsante per iniziare l’associazione quando TOTP non è configurato', () => {
    expect(fixture.nativeElement.textContent).toContain('Avvia associazione');
  });

  it('avvia l’associazione e mostra QR code e codice segreto restituito dal server', async () => {
    const setup: TotpSetupPayload = { secret: 'ABCDEF234567', otpauthUri: 'otpauth://totp/NewTech:test' };
    api.beginTotpSetup.and.returnValue(of(setup));
    const manager = fixture.debugElement.query(By.directive(TotpManagerComponent)).componentInstance as TotpManagerComponent;
    manager.startForm.setValue({ currentPassword: 'Password1!' });

    manager.start();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api.beginTotpSetup).toHaveBeenCalledWith('session-token', 'Password1!');
    expect(fixture.nativeElement.querySelector('#totp-secret').value).toBe(setup.secret);
    expect(fixture.nativeElement.querySelector('.totp-qr img').src).toContain('data:image/png;base64,');
    expect(fixture.nativeElement.textContent).toContain('Verifica e associa');
  });
});
