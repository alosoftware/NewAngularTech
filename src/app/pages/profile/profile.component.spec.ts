import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProfilePayload } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ProfileComponent } from './profile.component';

describe('ProfileComponent 2FA', () => {
  let fixture: ComponentFixture<ProfileComponent>;
  let component: ProfileComponent;

  beforeEach(async () => {
    const profile: ProfilePayload = {
      id: '1', email: 'utente@example.test', firstName: 'Mario', lastName: 'Rossi', phone: '',
      loginMethod: 'PASSWORD', totpReady: false, roleName: 'Utente', fullName: 'Mario Rossi', initials: 'MR'
    };
    const api = jasmine.createSpyObj<ApiService>('ApiService', [
      'profile', 'saveProfilePersonal', 'saveProfilePassword', 'saveProfileLoginMethod', 'saveProfilePhoto',
      'beginTotpSetup', 'confirmTotpSetup', 'disableTotp'
    ]);
    api.profile.and.returnValue(of(profile));
    const auth = jasmine.createSpyObj<AuthService>('AuthService', ['requireToken', 'replaceToken']);
    auth.requireToken.and.returnValue('session-token');

    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('mostra Avvia associazione nella scheda Accesso e 2FA del profilo', () => {
    component.setTab('access');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Avvia associazione');
    expect(fixture.nativeElement.querySelector('app-totp-manager')).not.toBeNull();
  });
});
