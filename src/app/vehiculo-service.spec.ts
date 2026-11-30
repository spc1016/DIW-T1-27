import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  CLAVE_VEHICULOS_LOCAL_STORAGE,
  DatosInscripcionVehiculo,
  VehiculoMuestra,
  VehiculoService,
} from './vehiculo-service';

const MOCK_VEHICULOS: readonly VehiculoMuestra[] = [
  {
    id: 1,
    dorsal: '14',
    modelo: 'Porsche 911 Carrera RS 2.7',
    anio: 1973,
    categoria: 'GRAN TURISMO',
    tono: 'verde',
    potencia: '210 CV · 2.687 cc',
    historial: 'Chasis serie Touring homologado FIA Grupo 4.',
    imagen: '/img/vehiculos/porsche-911-rs.svg',
    imagenAlt: 'Ilustración Porsche 911 Carrera RS 2.7 dorsal 14',
    resumen: 'Unidad homologada con doble cronometraje mecánico.',
  },
  {
    id: 2,
    dorsal: '27',
    modelo: 'Lancia Fulvia Coupé 1.6 HF',
    anio: 1972,
    categoria: 'TURISMO HISTÓRICO',
    tono: 'burdeos',
    potencia: '115 CV · 1.584 cc',
    historial: 'Preparación Fanalone de tracción delantera.',
    imagen: '/img/vehiculos/lancia-fulvia-hf.svg',
    imagenAlt: 'Ilustración Lancia Fulvia Coupé 1.6 HF dorsal 27',
    resumen: 'Preparación de regularidad clásica para tramos de montaña.',
  },
  {
    id: 3,
    dorsal: '42',
    modelo: 'Alfa Romeo Giulia Sprint GTA',
    anio: 1967,
    categoria: 'SPORT CLÁSICO',
    tono: 'verde',
    potencia: '115 CV · 1.570 cc',
    historial: 'Carrocería en aleación ligera Peraluman 25.',
    imagen: '/img/vehiculos/alfa-giulia-gta.svg',
    imagenAlt: 'Ilustración Alfa Romeo Giulia Sprint GTA dorsal 42',
    resumen: 'Carrocería ligera verificada en parque cerrado.',
  },
];

const EJEMPLO_INSCRIPCION: DatosInscripcionVehiculo = {
  piloto: 'Manuel Valdés',
  copiloto: 'Clara Serrano',
  email: 'equipo@classicmotor.es',
  telefono: '600123456',
  modelo: 'Seat 1430 FU 1600',
  anio: 1974,
  categoria: 'TURISMO HISTÓRICO',
  potencia: '95 CV',
  pasaporteFiva: 'FIVA-1974-099',
};

describe('VehiculoService', () => {
  let service: VehiculoService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VehiculoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('debe cargar los vehículos desde /data/vehiculos.json y devolver todos sin filtro', () => {
    expect(service.estadoCarga()).toBe('cargando');

    const req = httpMock.expectOne('/data/vehiculos.json');
    expect(req.request.method).toBe('GET');
    req.flush(MOCK_VEHICULOS);

    expect(service.estadoCarga()).toBe('listo');
    expect(service.obtenerTodas().length).toBe(3);
  });

  it('debe filtrar por categoría, tono, modelo o dorsal', () => {
    httpMock.expectOne('/data/vehiculos.json').flush(MOCK_VEHICULOS);

    expect(service.obtenerTodas('burdeos').length).toBe(1);
    expect(service.obtenerTodas('porsche')[0]?.dorsal).toBe('14');
    expect(service.obtenerTodas('42')[0]?.id).toBe(3);
  });

  it('debe obtener un vehículo por id y calcular idSiguiente circularmente', () => {
    httpMock.expectOne('/data/vehiculos.json').flush(MOCK_VEHICULOS);

    expect(service.obtenerPorId(1)?.dorsal).toBe('14');
    expect(service.obtenerPorId(99)).toBeUndefined();
    expect(service.idSiguiente(1)).toBe(2);
    expect(service.idSiguiente(3)).toBe(1);
    expect(service.idSiguiente(99)).toBe(1);
  });

  it('debe gestionar una colección vacía o error HTTP de forma controlada', () => {
    httpMock
      .expectOne('/data/vehiculos.json')
      .flush('Error', { status: 404, statusText: 'Not Found' });

    expect(service.estadoCarga()).toBe('error');
    expect(service.obtenerTodas()).toEqual([]);
    expect(service.idSiguiente(1)).toBe(0);
  });

  it('debe guardar vehículos en localStorage, acumularlos y rehidratarlos en una nueva instancia', () => {
    httpMock.expectOne('/data/vehiculos.json').flush(MOCK_VEHICULOS);

    const primero = service.guardarVehiculoInscrito(EJEMPLO_INSCRIPCION);
    expect(primero.ok).toBe(true);
    expect(primero.actualizado).toBe(false);
    expect(primero.vehiculo?.id).toBe(100);
    expect(primero.vehiculo?.dorsal).toBe('54');
    expect(primero.vehiculo?.tono).toBe('burdeos');
    expect(primero.vehiculo?.imagen).toBe('/img/vehiculo-burdeos.svg');

    const segundo = service.guardarVehiculoInscrito({
      ...EJEMPLO_INSCRIPCION,
      modelo: 'Mini Cooper 1300',
      anio: 1969,
      categoria: 'SPORT CLÁSICO',
      pasaporteFiva: 'FIVA-1969-055',
    });
    expect(segundo.ok).toBe(true);
    expect(segundo.vehiculo?.id).toBe(101);
    expect(segundo.vehiculo?.dorsal).toBe('55');
    expect(segundo.vehiculo?.tono).toBe('verde');

    const bruto = localStorage.getItem(CLAVE_VEHICULOS_LOCAL_STORAGE);
    expect(bruto).toBeTruthy();
    expect(JSON.parse(bruto ?? '[]').length).toBe(2);

    const fichaPublica = service.obtenerPorId(100);
    expect(fichaPublica?.modelo).toBe('Seat 1430 FU 1600');
    expect(fichaPublica?.resumen).not.toContain(EJEMPLO_INSCRIPCION.email);
    expect(fichaPublica?.historial).not.toContain(EJEMPLO_INSCRIPCION.telefono);

    // Simular recarga creando nueva instancia del servicio
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const nuevoServicio = TestBed.inject(VehiculoService);
    const nuevoHttpMock = TestBed.inject(HttpTestingController);
    nuevoHttpMock.expectOne('/data/vehiculos.json').flush(MOCK_VEHICULOS);

    expect(nuevoServicio.vehiculosInscritosLocales().length).toBe(2);
    expect(nuevoServicio.obtenerTodas().length).toBe(5);
    expect(nuevoServicio.obtenerPorId(101)?.modelo).toBe('Mini Cooper 1300');
    httpMock = nuevoHttpMock;
  });

  it('debe actualizar sin duplicar cuando coincide el pasaporte FIVA y permitir eliminar o limpiar', () => {
    httpMock.expectOne('/data/vehiculos.json').flush(MOCK_VEHICULOS);

    const alta = service.guardarVehiculoInscrito(EJEMPLO_INSCRIPCION);
    expect(alta.vehiculo?.dorsal).toBe('54');

    const actualizacion = service.guardarVehiculoInscrito({
      ...EJEMPLO_INSCRIPCION,
      modelo: 'Seat 1430 FU 1800',
      potencia: '118 CV',
      pasaporteFiva: 'fiva-1974-099',
    });

    expect(actualizacion.ok).toBe(true);
    expect(actualizacion.actualizado).toBe(true);
    expect(actualizacion.vehiculo?.id).toBe(100);
    expect(actualizacion.vehiculo?.dorsal).toBe('54');
    expect(service.vehiculosInscritosLocales().length).toBe(1);
    expect(service.obtenerPorId(100)?.modelo).toBe('Seat 1430 FU 1800');

    expect(service.eliminarVehiculoInscrito(999)).toBe(false);
    expect(service.eliminarVehiculoInscrito(100)).toBe(true);
    expect(service.vehiculosInscritosLocales().length).toBe(0);
    expect(localStorage.getItem(CLAVE_VEHICULOS_LOCAL_STORAGE)).toBeNull();

    service.guardarVehiculoInscrito(EJEMPLO_INSCRIPCION);
    expect(service.limpiarVehiculosInscritos()).toBe(true);
    expect(service.vehiculosInscritosLocales()).toEqual([]);
    expect(localStorage.getItem(CLAVE_VEHICULOS_LOCAL_STORAGE)).toBeNull();
  });

  it('debe recuperar de JSON corrupto en localStorage y reportar errores de escritura sin romper el catálogo', () => {
    httpMock.expectOne('/data/vehiculos.json').flush(MOCK_VEHICULOS);

    localStorage.setItem(CLAVE_VEHICULOS_LOCAL_STORAGE, '{json-corrupto');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const servicioRecuperado = TestBed.inject(VehiculoService);
    const httpRecuperado = TestBed.inject(HttpTestingController);
    httpRecuperado.expectOne('/data/vehiculos.json').flush(MOCK_VEHICULOS);

    expect(servicioRecuperado.vehiculosInscritosLocales()).toEqual([]);
    expect(servicioRecuperado.obtenerTodas().length).toBe(3);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const fallo = servicioRecuperado.guardarVehiculoInscrito(EJEMPLO_INSCRIPCION);
    expect(fallo.ok).toBe(false);
    expect(fallo.error).toBeTruthy();
    expect(servicioRecuperado.vehiculosInscritosLocales()).toEqual([]);
    httpMock = httpRecuperado;
  });
});
