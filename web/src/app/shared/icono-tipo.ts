import { Component, ElementRef, effect, inject, input } from '@angular/core';

import { SIMBOLOS, SimboloPin } from './mapa-base';

/**
 * Figura del tipo de inmueble (la misma de los pines) en el color del texto, para los filtros.
 * Los trazos son constantes del código, no datos del usuario.
 */
@Component({
  selector: 'app-icono-tipo',
  template: '',
  host: { class: 'icono-tipo', 'aria-hidden': 'true' },
})
export class IconoTipo {
  readonly simbolo = input.required<SimboloPin>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      const trazos = SIMBOLOS[this.simbolo()].replaceAll('#ffffff', 'currentColor');
      host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="5.5 5.5 19 17" width="18" height="16">${trazos}</svg>`;
    });
  }
}
