import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { SecondFactorChallenge, ShellData } from '../../core/models/portal.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent 2FA', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let auth: jasmine.SpyObj<AuthService>;
  let api: jasmine.SpyObj<ApiService>;
  let router: jasmine.SpyObj<Router>;

  const emailChallenge: SecondFactorChallenge = {
    requiresSecondFactor: true,
    challengeToken: 'challenge-token',
    method: 'PASSWORD_EMAIL_OTP',
    maskedDestination: 'u***@example.test',
    expiresInSeconds: 300
  };

  beforeEach(async () => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', [
      'hasToken', 'login', 'verifySecondFactor', 'resendSecondFactor', 'mustChangePassword'
    ]);
    api = jasmine.createSpyObj<ApiService>('ApiService', ['passwordRecoveryChoices']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    auth.hasToken.and.returnValue(false);
    auth.mustChangePassword.and.returnValue(false);
    api.passwordRecoveryChoices.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: ApiService, useValue: api },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('mostra la richiesta del codice senza creare una sessione', () => {
    auth.login.and.returnValue(of(emailChallenge));
    component.form.setValue({ login: 'utente@example.test', password: 'Password1!' });

    component.submit();
    fixture.detectChanges();

    expect(component.secondFactorChallenge).toEqual(emailChallenge);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Verifica l\'accesso');
    expect(fixture.nativeElement.textContent).toContain('u***@example.test');
  });

  it('crea la sessione soltanto dopo un codice valido', () => {
    auth.login.and.returnValue(of(emailChallenge));
    auth.verifySecondFactor.and.returnValue(of({} as ShellData));
    component.form.setValue({ login: 'utente@example.test', password: 'Password1!' });
    component.submit();
    component.secondFactorForm.setValue({ code: '123456' });

    component.submitSecondFactor();

    expect(auth.verifySecondFactor).toHaveBeenCalledWith('challenge-token', '123456');
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });
});
