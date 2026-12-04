import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CotacoesComponent } from './cotacoes.component';

describe('CotacoesComponent', () => {
  it('deve renderizar o titulo "Cotações"', async () => {
    await TestBed.configureTestingModule({
      imports: [CotacoesComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(CotacoesComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Cotações');
  });
});
