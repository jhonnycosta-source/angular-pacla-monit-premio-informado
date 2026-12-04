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
        { provide: KeycloakService, useValue: { keycloak: { authenticated: true }, login: vi.fn(), logout: vi.fn() } },
      ],
    }).compileComponents();
  });

  it('deve renderizar header, menu, area de conteudo e footer', () => {
    const fixture = TestBed.createComponent(MainComponent);
    fixture.detectChanges();

    const compiled: HTMLElement = fixture.nativeElement;
    expect(compiled.querySelector('header')).toBeTruthy();
    expect(compiled.querySelector('main router-outlet')).toBeTruthy();
    expect(compiled.querySelector('footer')).toBeTruthy();
  });

  it('deve exibir os links do menu para Painel e Cotacoes', () => {
    const fixture = TestBed.createComponent(MainComponent);
    fixture.detectChanges();

    const links = Array.from(fixture.nativeElement.querySelectorAll('nav.menu a')) as HTMLAnchorElement[];
    expect(links.map((a) => a.textContent?.trim())).toEqual(['Painel', 'Cotações']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/painel', '/cotacoes']);
  });
});
