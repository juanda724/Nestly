import { describe, expect, it } from 'vitest';

import { PublicacionDetalle } from './core/modelos';
import {
  caracteristicas,
  enlaceWhatsapp,
  fechaPublicacion,
  inmuebleConArticulo,
  normalizarCelular,
  precio,
  publicadoHace,
} from './shared/formato';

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

  it('resume las características de locales, oficinas y lotes', () => {
    const base = { habitaciones: null, banos: null, metrosCuadrados: null };
    expect(caracteristicas({ ...base, tipoInmueble: 'LOCAL', banos: 1, metrosCuadrados: 45 })).toBe('1 baño · 45 m²');
    expect(caracteristicas({ ...base, tipoInmueble: 'OFICINA', banos: 2, metrosCuadrados: 80 })).toBe('2 baños · 80 m²');
    expect(caracteristicas({ ...base, tipoInmueble: 'LOTE', metrosCuadrados: 300 })).toBe('300 m²');
  });

  it('usa el artículo correcto con los tipos nuevos', () => {
    expect(inmuebleConArticulo('OFICINA')).toBe('la oficina');
    expect(inmuebleConArticulo('LOCAL')).toBe('el local');
    expect(inmuebleConArticulo('LOTE')).toBe('el lote');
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

  it('cuenta los días de publicación por fecha de calendario en Colombia', () => {
    // 8:00 a. m. del 4 de diciembre en Colombia (UTC-5)
    const ahora = Date.parse('2026-12-04T13:00:00Z');
    expect(publicadoHace('2026-12-04T05:30:00Z', ahora)).toBe('Publicado hoy');
    // 11:00 p. m. del día anterior en Colombia, aunque en UTC ya era 4 de diciembre
    expect(publicadoHace('2026-12-04T04:00:00Z', ahora)).toBe('Publicado ayer');
    expect(publicadoHace('2026-11-25T15:00:00Z', ahora)).toBe('Publicado hace 9 días');
    expect(publicadoHace('2026-11-04T15:00:00Z', ahora)).toBe('Publicado hace 30 días');
    expect(publicadoHace('2026-11-03T15:00:00Z', ahora)).toBe('Publicado hace 1 mes');
    expect(publicadoHace('2026-09-30T15:00:00Z', ahora)).toBe('Publicado hace 2 meses');
    // A las 11:50 p. m. sigue siendo el mismo día
    expect(publicadoHace('2026-12-04T05:30:00Z', Date.parse('2026-12-05T04:50:00Z'))).toBe('Publicado hoy');
  });

  it('muestra la fecha de publicación de Colombia en el detalle', () => {
    // 10:00 p. m. del 25 de noviembre en Colombia
    expect(fechaPublicacion('2026-11-26T03:00:00Z')).toBe('Publicado el 25 de noviembre de 2026');
  });
});
