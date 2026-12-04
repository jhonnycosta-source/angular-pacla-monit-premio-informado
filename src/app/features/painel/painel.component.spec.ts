import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PainelComponent } from './painel.component';

describe('PainelComponent', () => {
  it('deve renderizar o titulo "Painel de cotações com prêmio informado"', async () => {
    await TestBed.configureTestingModule({
      imports: [PainelComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(PainelComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Painel de cotações com prêmio informado');
  });
});
