import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ItinerarioMockData, NavItem } from '../../navegacion-service';
import { Header } from './header';

const MOCK_NAVEGACION: readonly NavItem[] = [
  {
    id: 1,
    etiqueta: 'Inicio',
    ruta: '/inicio',
    exacto: true,
    descripcion: 'Portada',
    grupo: 'principal',
  },
  {
    id: 2,
    etiqueta: 'Catálogo',
    ruta: '/catalogo',
    exacto: false,
    descripcion: 'Parque',
    grupo: 'principal',
  },
];

const MOCK_ITINERARIO: ItinerarioMockData = {
  tramos: [],
  clasificacion: [],
};

describe('Header', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  const responderMocksPendientes = (): void => {
    httpMock.match('/data/navegacion.json').forEach((req) => req.flush(MOCK_NAVEGACION));
    httpMock.match('/data/itinerario.json').forEach((req) => req.flush(MOCK_ITINERARIO));
  };

  it('debe crear el componente de cabecera con enlaces principales', () => {
    const fixture = TestBed.createComponent(Header);
    responderMocksPendientes();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('a.cabecera__salto')?.getAttribute('href')).toBe(
      '#contenido-principal',
    );
    expect(compiled.querySelector('header.cabecera .cabecera__bisel')).toBeTruthy();
    expect(compiled.querySelector('header.cabecera .filete-cromo')).toBeTruthy();

    const navLinks = compiled.querySelectorAll('.cabecera__enlace');
    expect(navLinks.length).toBe(2);
    expect(Array.from(navLinks).map((el) => el.textContent?.trim())).toEqual(['Inicio', 'Catálogo']);
  });

  it('debe alternar el menú móvil y cerrarlo al pulsar Escape', () => {
    const fixture = TestBed.createComponent(Header);
    responderMocksPendientes();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const toggleBtn = compiled.querySelector('.cabecera__boton-menu') as HTMLButtonElement;
    const nav = compiled.querySelector('#menu-principal') as HTMLElement;

    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(nav.classList.contains('cabecera__nav--abierta')).toBe(false);

    toggleBtn.click();
    fixture.detectChanges();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    expect(nav.classList.contains('cabecera__nav--abierta')).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(nav.classList.contains('cabecera__nav--abierta')).toBe(false);
  });
});
