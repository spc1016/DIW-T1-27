import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, of } from 'rxjs';

export const CLAVE_VEHICULOS_LOCAL_STORAGE = 'diw_t1_27_vehiculos_inscritos_v1';

export interface VehiculoMuestra {
  id: number;
  dorsal: string;
  modelo: string;
  anio: number;
  categoria: string;
  tono: 'verde' | 'burdeos';
  potencia: string;
  historial: string;
  imagen: string;
  imagenAlt: string;
  resumen: string;
}

export interface DatosInscripcionVehiculo {
  piloto: string;
  copiloto: string;
  email: string;
  telefono: string;
  modelo: string;
  anio: number;
  categoria: string;
  potencia: string;
  pasaporteFiva: string;
}

export interface VehiculoInscrito extends VehiculoMuestra {
  referencia: string;
  piloto: string;
  copiloto: string;
  email: string;
  telefono: string;
  pasaporteFiva: string;
  fechaRegistro: string;
}

export interface ResultadoGuardadoVehiculo {
  ok: boolean;
  actualizado: boolean;
  vehiculo?: VehiculoInscrito;
  error?: string;
}

export type EstadoCarga = 'cargando' | 'listo' | 'error';

function esVehiculoInscritoValido(valor: unknown): valor is VehiculoInscrito {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }

  const registro = valor as Record<string, unknown>;
  return (
    typeof registro['id'] === 'number' &&
    Number.isInteger(registro['id']) &&
    registro['id'] > 0 &&
    typeof registro['dorsal'] === 'string' &&
    registro['dorsal'].trim().length > 0 &&
    typeof registro['modelo'] === 'string' &&
    registro['modelo'].trim().length >= 3 &&
    typeof registro['anio'] === 'number' &&
    Number.isInteger(registro['anio']) &&
    registro['anio'] >= 1925 &&
    registro['anio'] <= 1975 &&
    typeof registro['categoria'] === 'string' &&
    registro['categoria'].trim().length > 0 &&
    (registro['tono'] === 'verde' || registro['tono'] === 'burdeos') &&
    typeof registro['potencia'] === 'string' &&
    registro['potencia'].trim().length > 0 &&
    typeof registro['pasaporteFiva'] === 'string' &&
    registro['pasaporteFiva'].trim().length >= 4 &&
    typeof registro['referencia'] === 'string' &&
    typeof registro['piloto'] === 'string' &&
    typeof registro['copiloto'] === 'string' &&
    typeof registro['email'] === 'string' &&
    typeof registro['telefono'] === 'string' &&
    typeof registro['imagen'] === 'string' &&
    typeof registro['imagenAlt'] === 'string' &&
    typeof registro['resumen'] === 'string' &&
    typeof registro['historial'] === 'string' &&
    typeof registro['fechaRegistro'] === 'string'
  );
}

@Injectable({
  providedIn: 'root',
})
export class VehiculoService {
  private readonly http = inject(HttpClient);
  private readonly coleccionBase = signal<readonly VehiculoMuestra[]>([]);
  private readonly coleccionLocal = signal<readonly VehiculoInscrito[]>(
    this.cargarDesdeLocalStorage(),
  );
  private readonly coleccion = computed<readonly VehiculoMuestra[]>(() => [
    ...this.coleccionBase(),
    ...this.coleccionLocal(),
  ]);
  private readonly estadoCargaInterno = signal<EstadoCarga>('cargando');

  readonly estadoCarga = this.estadoCargaInterno.asReadonly();
  readonly vehiculosInscritosLocales = this.coleccionLocal.asReadonly();

  private readonly inicializacion = this.cargarDesdeJson();

  private cargarDesdeJson(): void {
    this.http
      .get<readonly VehiculoMuestra[]>('/data/vehiculos.json')
      .pipe(
        catchError(() => {
          this.estadoCargaInterno.set('error');
          return of(null);
        }),
      )
      .subscribe((datos) => {
        if (datos !== null) {
          this.coleccionBase.set(datos);
          this.estadoCargaInterno.set('listo');
        }
      });
  }

  obtenerTodas(filtro?: string): VehiculoMuestra[] {
    const lista = this.coleccion();
    if (!filtro) {
      return [...lista];
    }

    const termino = filtro.trim().toLowerCase();
    if (!termino) {
      return [...lista];
    }

    const terminoSinCeros = termino.replace(/^0+/, '');
    return lista.filter((vehiculo) => {
      const dorsalLower = vehiculo.dorsal.toLowerCase();
      const dorsalSinCeros = dorsalLower.replace(/^0+/, '');
      const coincideDorsal =
        dorsalLower.includes(termino) ||
        (terminoSinCeros.length > 0 && dorsalSinCeros === terminoSinCeros);

      return (
        vehiculo.categoria.toLowerCase().includes(termino) ||
        vehiculo.tono.toLowerCase() === termino ||
        vehiculo.modelo.toLowerCase().includes(termino) ||
        String(vehiculo.anio).includes(termino) ||
        coincideDorsal
      );
    });
  }

  obtenerPorId(id: number): VehiculoMuestra | undefined {
    return this.coleccion().find((vehiculo) => vehiculo.id === id);
  }

  idSiguiente(idActual: number): number {
    const lista = this.coleccion();
    if (lista.length === 0) {
      return 0;
    }

    const indice = lista.findIndex((vehiculo) => vehiculo.id === idActual);
    if (indice === -1) {
      return lista[0].id;
    }

    const siguienteIndice = (indice + 1) % lista.length;
    return lista[siguienteIndice].id;
  }

  guardarVehiculoInscrito(datos: DatosInscripcionVehiculo): ResultadoGuardadoVehiculo {
    const pasaporteNormalizado = datos.pasaporteFiva.trim().toUpperCase();
    const localesActuales = this.coleccionLocal();
    const indiceExistente = localesActuales.findIndex(
      (item) => item.pasaporteFiva.toUpperCase() === pasaporteNormalizado,
    );

    const actualizado = indiceExistente !== -1;
    const idAsignado = actualizado
      ? localesActuales[indiceExistente].id
      : this.calcularSiguienteId();
    const dorsalAsignado = actualizado
      ? localesActuales[indiceExistente].dorsal
      : this.calcularSiguienteDorsal();

    const vehiculo = this.construirVehiculoInscrito(
      datos,
      idAsignado,
      dorsalAsignado,
      pasaporteNormalizado,
    );

    const nuevaLista = actualizado
      ? localesActuales.map((item, idx) => (idx === indiceExistente ? vehiculo : item))
      : [...localesActuales, vehiculo];

    const errorEscritura = this.escribirEnLocalStorage(nuevaLista);
    if (errorEscritura !== null) {
      return {
        ok: false,
        actualizado: false,
        error: errorEscritura,
      };
    }

    this.coleccionLocal.set(nuevaLista);
    return {
      ok: true,
      actualizado,
      vehiculo,
    };
  }

  eliminarVehiculoInscrito(id: number): boolean {
    const localesActuales = this.coleccionLocal();
    const nuevaLista = localesActuales.filter((item) => item.id !== id);
    if (nuevaLista.length === localesActuales.length) {
      return false;
    }

    if (nuevaLista.length === 0) {
      return this.limpiarVehiculosInscritos();
    }

    const errorEscritura = this.escribirEnLocalStorage(nuevaLista);
    if (errorEscritura !== null) {
      return false;
    }

    this.coleccionLocal.set(nuevaLista);
    return true;
  }

  limpiarVehiculosInscritos(): boolean {
    const storage = this.obtenerStorage();
    if (!storage) {
      return false;
    }

    try {
      storage.removeItem(CLAVE_VEHICULOS_LOCAL_STORAGE);
      this.coleccionLocal.set([]);
      return true;
    } catch {
      return false;
    }
  }

  private obtenerStorage(): Storage | null {
    try {
      if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
        return null;
      }
      return globalThis.localStorage;
    } catch {
      return null;
    }
  }

  private cargarDesdeLocalStorage(): VehiculoInscrito[] {
    const storage = this.obtenerStorage();
    if (!storage) {
      return [];
    }

    try {
      const bruto = storage.getItem(CLAVE_VEHICULOS_LOCAL_STORAGE);
      if (!bruto) {
        return [];
      }

      const parsed: unknown = JSON.parse(bruto);
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter(esVehiculoInscritoValido);
    } catch {
      return [];
    }
  }

  private escribirEnLocalStorage(lista: readonly VehiculoInscrito[]): string | null {
    const storage = this.obtenerStorage();
    if (!storage) {
      return 'El navegador no permite acceder al almacenamiento local para guardar la inscripción.';
    }

    try {
      storage.setItem(CLAVE_VEHICULOS_LOCAL_STORAGE, JSON.stringify(lista));
      return null;
    } catch {
      return 'No se pudo guardar el vehículo en el almacenamiento local del navegador. Revise los permisos o el espacio disponible.';
    }
  }

  private calcularSiguienteId(): number {
    const maxId = this.coleccion().reduce((max, vehiculo) => Math.max(max, vehiculo.id), 99);
    return maxId + 1;
  }

  private calcularSiguienteDorsal(): string {
    const maxDorsal = this.coleccion().reduce((max, vehiculo) => {
      const valor = Number.parseInt(vehiculo.dorsal, 10);
      return Number.isFinite(valor) ? Math.max(max, valor) : max;
    }, 53);
    return String(maxDorsal + 1).padStart(2, '0');
  }

  private resolverTonoPorCategoria(categoria: string): 'verde' | 'burdeos' {
    const normalizada = categoria.trim().toUpperCase();
    if (normalizada === 'GRAN TURISMO' || normalizada === 'TURISMO HISTÓRICO') {
      return 'burdeos';
    }
    return 'verde';
  }

  private construirVehiculoInscrito(
    datos: DatosInscripcionVehiculo,
    id: number,
    dorsal: string,
    pasaporteNormalizado: string,
  ): VehiculoInscrito {
    const modelo = datos.modelo.trim();
    const anio = Number(datos.anio);
    const categoria = datos.categoria.trim();
    const potencia = datos.potencia.trim();
    const piloto = datos.piloto.trim();
    const copiloto = datos.copiloto.trim();
    const email = datos.email.trim();
    const telefono = datos.telefono.trim();
    const tono = this.resolverTonoPorCategoria(categoria);
    const imagen = tono === 'burdeos' ? '/img/vehiculo-burdeos.svg' : '/img/vehiculo-verde.svg';
    const referencia = `REG-2026-${String(anio).slice(-2)}${dorsal}`;

    return {
      id,
      dorsal,
      referencia,
      modelo,
      anio,
      categoria,
      tono,
      potencia,
      piloto,
      copiloto,
      email,
      telefono,
      pasaporteFiva: pasaporteNormalizado,
      imagen,
      imagenAlt: `Ilustración oficial de parque cerrado para ${modelo} (${anio})`,
      resumen: `Inscripción local verificada (${referencia}) · Pasaporte ${pasaporteNormalizado}.`,
      historial: `Vehículo inscrito en el navegador bajo categoría ${categoria}. Equipo titular: ${piloto} / ${copiloto}. Referencia administrativa ${referencia}.`,
      fechaRegistro: new Date().toISOString(),
    };
  }
}
