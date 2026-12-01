import { describe, expect, it } from 'vitest';

import { PublicacionDetalle } from './core/modelos';
import { caracteristicas, enlaceWhatsapp, normalizarCelular, precio } from './shared/formato';

describe('formato', () => {
  it('muestra el precio en pesos y agrega "/ mes" en arriendo', () => {
    expect(precio(1200000, 'ARRIENDO')).toMatch(/1\.200\.000 \/ mes$/);
    expect(precio(350000000, 'VENTA')).toMatch(/350\.000\.000$/);
  });

  it('normaliza celulares escritos con espacios o con el indicativo 57', () => {
    expect(normalizarCelular('300 123 4567')).toBe('3001234567');
    expect(normalizarCelular('+57 300-123-4567')).toBe('3001234567');
    expect(normalizarCelular('')).toBe('');
  });

  it('resume las características usando singular y plural', () => {
    expect(caracteristicas({ habitaciones: 1, banos: 1, metrosCuadrados: null })).toBe('1 habitación · 1 baño');
    expect(caracteristicas({ tipoInmueble: 'APARTAESTUDIO', habitaciones: 1, banos: 1, metrosCuadrados: 32 })).toBe(
      '1 habitación · 1 baño · 32 m²',
    );
    expect(caracteristicas({ habitaciones: 3, banos: 2, metrosCuadrados: 75 })).toBe(
      '3 habitaciones · 2 baños · 75 m²',
    );
  });

  it('resume las características propias de una habitación', () => {
    const base = { tipoInmueble: 'HABITACION' as const, habitaciones: null, banos: null };
    expect(
      caracteristicas({ ...base, metrosCuadrados: 12, banoPrivado: true, amoblada: true, habitacionesDisponibles: 2 }),
    ).toBe('Baño privado · Amoblada · 2 disponibles · 12 m²');
    // Con una sola disponible no se repite el número
    expect(
      caracteristicas({ ...base, metrosCuadrados: null, banoPrivado: false, amoblada: false, habitacionesDisponibles: 1 }),
    ).toBe('Baño compartido · Sin amoblar');
  });

  it('usa el artículo correcto en el mensaje de WhatsApp', () => {
    const datos = { contactoNombre: 'Ana', contactoTelefono: '3001234567', barrio: 'Centro', precio: 550000 };
    const habitacion = enlaceWhatsapp({ ...datos, tipoInmueble: 'HABITACION', tipoOperacion: 'ARRIENDO' } as PublicacionDetalle);
    expect(decodeURIComponent(habitacion)).toContain('vi en Nestly la habitación en arriendo del barrio Centro');
    const casa = enlaceWhatsapp({ ...datos, tipoInmueble: 'CASA', tipoOperacion: 'VENTA' } as PublicacionDetalle);
    expect(decodeURIComponent(casa)).toContain('vi en Nestly la casa en venta');
  });

  it('arma el enlace de WhatsApp con indicativo y mensaje', () => {
    const enlace = enlaceWhatsapp({
      contactoNombre: 'Ana',
      contactoTelefono: '3001234567',
      tipoInmueble: 'APARTAMENTO',
      tipoOperacion: 'ARRIENDO',
      barrio: 'La Castellana',
      precio: 1200000,
    } as PublicacionDetalle);
    expect(enlace.startsWith('https://wa.me/573001234567?text=')).toBe(true);
    expect(decodeURIComponent(enlace)).toContain('apartamento en arriendo del barrio La Castellana');
  });
});
