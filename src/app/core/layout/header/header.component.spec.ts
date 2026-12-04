import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { KeycloakService } from '@core/auth/keycloak.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let keycloakServiceMock: {
    keycloak: { authenticated: boolean };
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    keycloakServiceMock = {
      keycloak: { authenticated: false },
      login: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        { provide: KeycloakService, useValue: keycloakServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
  });

  it('should show only the login link when not authenticated', () => {
    fixture.detectChanges();

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Login');
    expect(text).not.toContain('Logout');
  });

  it('should call login on the service when login() runs', async () => {
    fixture.detectChanges();

    await fixture.componentInstance.login();

    expect(keycloakServiceMock.login).toHaveBeenCalled();
  });

  it('should show the logout link and call logout when authenticated', async () => {
    keycloakServiceMock.keycloak.authenticated = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Logout');

    await fixture.componentInstance.logout();

    expect(keycloakServiceMock.logout).toHaveBeenCalled();
  });

  it('should call login when the login link is clicked', () => {
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.auth').click();

    expect(keycloakServiceMock.login).toHaveBeenCalled();
  });

  it('should call logout when the logout link is clicked', () => {
    keycloakServiceMock.keycloak.authenticated = true;
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.auth').click();

    expect(keycloakServiceMock.logout).toHaveBeenCalled();
  });
});
