import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { FiltroTipo } from './filtro-tipo';

describe('FiltroTipo', () => {
  async function crear() {
    const fixture = TestBed.createComponent(FiltroTipo);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const boton = host.querySelector<HTMLButtonElement>('button[aria-haspopup]')!;
    return { fixture, host, boton };
  }

  it('muestra "Todos los tipos" y abre las cinco opciones', async () => {
    const { fixture, host, boton } = await crear();
    expect(boton.textContent).toContain('Todos los tipos');
    expect(host.querySelector('[role="menu"]')).toBeNull();

    boton.click();
    await fixture.whenStable();

    const opciones = Array.from(host.querySelectorAll('[role="menuitemradio"]')).map((o) => o.textContent?.trim());
    expect(opciones).toEqual(['Todos los tipos', 'Vivienda', 'Local', 'Oficina', 'Lote']);
    expect(boton.getAttribute('aria-expanded')).toBe('true');
  });

  it('al elegir una opción cambia el valor y cierra el menú', async () => {
    const { fixture, host, boton } = await crear();
    boton.click();
    await fixture.whenStable();

    const oficina = Array.from(host.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')).find(
      (o) => o.textContent?.trim() === 'Oficina',
    )!;
    oficina.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.valor()).toBe('OFICINA');
    expect(host.querySelector('[role="menu"]')).toBeNull();
    expect(boton.textContent).toContain('Oficina');
    expect(boton.classList).toContain('chip--activo');
  });
});
