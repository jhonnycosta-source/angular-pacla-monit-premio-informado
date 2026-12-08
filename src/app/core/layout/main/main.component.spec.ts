import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { KeycloakService } from '@core/auth/keycloak.service';
import { MainComponent } from './main.component';

describe('MainComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MainComponent],
      providers: [
        provideRouter([]),
        {
          provide: KeycloakService,
          useValue: {
            keycloak: { authenticated: true },
            profile: { firstName: 'Ana', email: 'ana@porto' },
            logout: vi.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  it('deve renderizar o shell, o cabecalho e a area de conteudo', () => {
    const fixture = TestBed.createComponent(MainComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    expect(compiled.querySelector('porto-shell-panel')).toBeTruthy();
    expect(compiled.querySelector('porto-shell-header')).toBeTruthy();
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('deve exibir Painel e Cotacoes no menu', () => {
    const fixture = TestBed.createComponent(MainComponent);
    fixture.detectChanges();

    const texto: string = fixture.nativeElement.textContent ?? '';
    expect(texto).toContain('Painel');
    expect(texto).toContain('Cotações');
  });
});
