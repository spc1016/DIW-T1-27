import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ItinerarioMockData, NavItem } from '../../navegacion-service';
import { Footer } from './footer';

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

describe('Footer', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  const responderMocksPendientes = (): void => {
    httpMock.match('/data/navegacion.json').forEach((req) => req.flush(MOCK_NAVEGACION));
    httpMock.match('/data/itinerario.json').forEach((req) => req.flush(MOCK_ITINERARIO));
  };

  it('debe crear el componente de pie de página con lema y enlaces principales', () => {
    const fixture = TestBed.createComponent(Footer);
    responderMocksPendientes();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('footer.pie .filete-cromo')).toBeTruthy();
    expect(compiled.querySelector('footer.pie')?.textContent).toContain(
      'El tiempo exacto, con la elegancia de antes.',
    );

    const footerLinks = compiled.querySelectorAll('.pie__enlace');
    expect(footerLinks.length).toBe(2);
    expect(Array.from(footerLinks).map((el) => el.textContent?.trim())).toEqual([
      'Inicio',
      'Catálogo',
    ]);
  });
});
