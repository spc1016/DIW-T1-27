import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CLAVE_VEHICULOS_LOCAL_STORAGE } from '../../vehiculo-service';
import { Inscripcion } from './inscripcion';

describe('Inscripcion', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Inscripcion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.match('/data/vehiculos.json').forEach((req) => req.flush([]));
    httpMock.verify();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const rellenarFormularioValido = (
    el: HTMLElement,
    overrides?: Partial<{
      modelo: string;
      anio: string;
      categoria: string;
      potencia: string;
      pasaporteFiva: string;
    }>,
  ): void => {
    const setInput = (selector: string, valor: string): void => {
      const input = el.querySelector(selector) as HTMLInputElement;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    };

    setInput('#inscripcion-piloto', 'Manuel Valdés');
    setInput('#inscripcion-copiloto', 'Clara Serrano');
    setInput('#inscripcion-email', 'valdes@classicmotor.es');
    setInput('#inscripcion-telefono', '600123456');
    setInput('#inscripcion-modelo', overrides?.modelo ?? 'Porsche 911 Carrera RS 2.7');
    setInput('#inscripcion-anio', overrides?.anio ?? '1973');
    setInput('#inscripcion-potencia', overrides?.potencia ?? '210 CV');
    setInput('#inscripcion-fiva', overrides?.pasaporteFiva ?? 'FIVA-1973-014');

    const selectCat = el.querySelector('#inscripcion-categoria') as HTMLSelectElement;
    selectCat.value = overrides?.categoria ?? 'GRAN TURISMO';
    selectCat.dispatchEvent(new Event('change'));

    const check = el.querySelector('#inscripcion-reglamento') as HTMLInputElement;
    if (!check.checked) {
      check.click();
    }
  };

  it('debe bloquear envío inválido, no escribir en localStorage y mostrar errores accesibles', () => {
    const fixture = TestBed.createComponent(Inscripcion);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(el.querySelector('.inscripcion__resguardo')).toBeNull();
    expect(localStorage.getItem(CLAVE_VEHICULOS_LOCAL_STORAGE)).toBeNull();
    expect(el.querySelectorAll('.campo-carnet__error').length).toBeGreaterThanOrEqual(8);

    const piloto = el.querySelector('#inscripcion-piloto') as HTMLInputElement;
    expect(piloto.getAttribute('aria-invalid')).toBe('true');
    expect(piloto.getAttribute('aria-describedby')).toBe('error-piloto');
  });

  it('debe rechazar correo mal formado y años fuera de 1925-1975', () => {
    const fixture = TestBed.createComponent(Inscripcion);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const setInput = (selector: string, valor: string): void => {
      const input = el.querySelector(selector) as HTMLInputElement;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
    };

    setInput('#inscripcion-email', 'correo-invalido');
    setInput('#inscripcion-anio', '1990');
    fixture.detectChanges();

    expect(el.querySelector('#error-email')?.textContent).toContain('correo electrónico');
    expect(el.querySelector('#error-anio')?.textContent).toContain('1925 y 1975');
  });

  it('debe guardar el coche en localStorage, mostrar resguardo y reiniciar limpio con Nueva Inscripción', () => {
    const fixture = TestBed.createComponent(Inscripcion);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    rellenarFormularioValido(el);

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const resguardo = el.querySelector('.inscripcion__resguardo');
    expect(resguardo).toBeTruthy();
    expect(resguardo?.textContent).toContain('Guardado en el navegador');
    expect(resguardo?.textContent).toContain('54');
    expect(resguardo?.textContent).toContain('Manuel Valdés / Clara Serrano');
    expect(resguardo?.textContent).toContain('Porsche 911 Carrera RS 2.7 · 1973');
    expect(resguardo?.textContent).toContain('FIVA-1973-014');

    const guardadoRaw = localStorage.getItem(CLAVE_VEHICULOS_LOCAL_STORAGE);
    expect(guardadoRaw).toBeTruthy();
    const guardados = JSON.parse(guardadoRaw ?? '[]');
    expect(guardados.length).toBe(1);
    expect(guardados[0].modelo).toBe('Porsche 911 Carrera RS 2.7');
    expect(guardados[0].dorsal).toBe('54');

    expect(el.querySelector('.inscripcion__guardados')?.textContent).toContain(
      'Vehículos guardados en este navegador (1)',
    );

    const btnNueva = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Nueva Inscripción'),
    );
    btnNueva?.click();
    fixture.detectChanges();

    expect(el.querySelector('.inscripcion__resguardo')).toBeNull();
    expect(el.querySelectorAll('.campo-carnet__error').length).toBe(0);
    expect((el.querySelector('#inscripcion-piloto') as HTMLInputElement).value).toBe('');
  });

  it('debe actualizar pasaporte FIVA repetido, acumular distintos vehículos y permitir eliminar o vaciar', () => {
    const fixture = TestBed.createComponent(Inscripcion);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    rellenarFormularioValido(el, { pasaporteFiva: 'FIVA-1973-014' });
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const btnNueva = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Nueva Inscripción'),
    );
    btnNueva?.click();
    fixture.detectChanges();

    // Reenviar mismo pasaporte en minúsculas -> actualiza en lugar de duplicar
    rellenarFormularioValido(el, {
      modelo: 'Porsche 911 Carrera RS 2.7 Lightweight',
      pasaporteFiva: 'fiva-1973-014',
    });
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(el.querySelector('.inscripcion__resguardo')?.textContent).toContain(
      'Registro local actualizado',
    );
    expect(el.querySelectorAll('.inscripcion__guardado-item').length).toBe(1);

    // Añadir un segundo vehículo distinto
    const btnNueva2 = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Nueva Inscripción'),
    );
    btnNueva2?.click();
    fixture.detectChanges();

    rellenarFormularioValido(el, {
      modelo: 'Alpine A110 1600S',
      anio: '1971',
      categoria: 'SPORT CLÁSICO',
      pasaporteFiva: 'FIVA-1971-053',
    });
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(el.querySelectorAll('.inscripcion__guardado-item').length).toBe(2);

    // Eliminar uno individualmente
    const btnEliminar = el.querySelector(
      'button[aria-label*="Alpine A110 1600S"]',
    ) as HTMLButtonElement;
    btnEliminar.click();
    fixture.detectChanges();

    expect(el.querySelectorAll('.inscripcion__guardado-item').length).toBe(1);

    // Vaciar registros locales
    const btnVaciar = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Vaciar registros locales'),
    );
    btnVaciar?.click();
    fixture.detectChanges();

    expect(el.querySelector('.inscripcion__guardados')).toBeNull();
    expect(localStorage.getItem(CLAVE_VEHICULOS_LOCAL_STORAGE)).toBeNull();
  });

  it('debe mostrar aviso accesible si localStorage falla al guardar sin perder el resguardo', () => {
    const fixture = TestBed.createComponent(Inscripcion);
    fixture.detectChanges();

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const el = fixture.nativeElement as HTMLElement;
    rellenarFormularioValido(el);
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(el.querySelector('.inscripcion__resguardo')).toBeTruthy();
    expect(el.querySelector('.inscripcion__resguardo')?.textContent).toContain(
      'Solo en esta sesión',
    );
    const alerta = el.querySelector('.inscripcion__aviso-error[role="alert"]');
    expect(alerta).toBeTruthy();
    expect(alerta?.textContent).toContain('almacenamiento local');
  });
});
