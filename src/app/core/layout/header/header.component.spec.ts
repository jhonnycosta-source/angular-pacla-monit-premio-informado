import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KeycloakService } from '@core/auth/keycloak.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let keycloakServiceMock: {
    keycloak: { authenticated: boolean };
    profile: { email?: string } | undefined;
    userFullName: string | undefined;
    userName: string | undefined;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    keycloakServiceMock = {
      keycloak: { authenticated: true },
      profile: { email: 'ana@porto' },
      userFullName: 'Ana Souza',
      userName: 'Ana Souza',
      logout: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        { provide: KeycloakService, useValue: keycloakServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
  });

  it('deve exibir o nome e o email do usuario logado no shell', () => {
    fixture.detectChanges();

    const texto: string = fixture.nativeElement.textContent;
    expect(fixture.nativeElement.querySelector('porto-shell-header')).toBeTruthy();
    expect(fixture.componentInstance.nomeUsuario).toBe('Ana Souza');
    expect(fixture.componentInstance.emailUsuario).toBe('ana@porto');
    expect(texto).toContain('Ana Souza');
  });

  it('deve chamar o logout do Keycloak ao sair da conta', async () => {
    fixture.detectChanges();

    await fixture.componentInstance.sair();

    expect(keycloakServiceMock.logout).toHaveBeenCalled();
  });
});
