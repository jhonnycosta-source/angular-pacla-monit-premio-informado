import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { KeycloackService } from '@services/keycloack.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let keycloackServiceMock: {
    keycloak: { authenticated: boolean };
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    keycloackServiceMock = {
      keycloak: { authenticated: false },
      login: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        { provide: KeycloackService, useValue: keycloackServiceMock },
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

    expect(keycloackServiceMock.login).toHaveBeenCalled();
  });

  it('should show navigation links and call logout when authenticated', async () => {
    keycloackServiceMock.keycloak.authenticated = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Logout');

    await fixture.componentInstance.logout();

    expect(keycloackServiceMock.logout).toHaveBeenCalled();
  });
});
