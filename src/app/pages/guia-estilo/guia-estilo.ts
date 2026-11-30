import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CuadroInstrumentos } from '../../cuadro-instrumentos/cuadro-instrumentos';
import { FilaClasificacion, PageShellMeta } from '../../navegacion-service';

interface MuestraColorEd1 {
  rol: string;
  nombre: string;
  hex: string;
  proporcion: string;
  peso: number;
  uso: string;
}

interface MuestraTokenAuxiliarEd1 {
  nombre: string;
  valor: string;
  regla: string;
  clase: string;
}

interface MuestraTipografiaEd1 {
  nivel: string;
  familia: string;
  tamano: string;
  clase: string;
  ejemplo: string;
}

@Component({
  selector: 'app-guia-estilo',
  imports: [RouterLink, CuadroInstrumentos],
  templateUrl: './guia-estilo.html',
  styleUrl: './guia-estilo.scss',
})
export class GuiaEstilo {
  protected readonly cabecera: PageShellMeta = {
    etiquetaTecnica: 'MANUAL DE IDENTIDAD · ED. I (1925–1975)',
    titulo: 'Guía de estilos · Regularidad Clásica',
    subtitulo:
      'Fondo verde carreras, hojas de papel marfil para lectura y tipografía variable Archivo en tres anchuras (Expanded 125%, normal 100% y Condensed 75%).',
  };

  protected readonly paleta: readonly MuestraColorEd1[] = [
    {
      rol: 'Fondo general',
      nombre: 'Verde carreras',
      hex: '#1F3B2D',
      proporcion: '45%',
      peso: 45,
      uso: 'Fondo general, cabecera y portada.',
    },
    {
      rol: 'Hojas de lectura',
      nombre: 'Marfil',
      hex: '#EEE8DC',
      proporcion: '30%',
      peso: 30,
      uso: 'Hojas de lectura (formularios, fichas, tablas) y texto sobre verde.',
    },
    {
      rol: 'Tinta e instrumentos',
      nombre: 'Tinta',
      hex: '#141816',
      proporcion: '15%',
      peso: 15,
      uso: 'Texto sobre hoja, instrumentos, tarjetas de tramo y pie.',
    },
    {
      rol: 'Acento táctil',
      nombre: 'Cuero coñac',
      hex: '#A36A3A',
      proporcion: '6%',
      peso: 6,
      uso: 'Foco sobre marfil, fila líder y bisel del logotipo.',
    },
    {
      rol: 'Acento de alerta',
      nombre: 'Burdeos',
      hex: '#6B1F2A',
      proporcion: '4%',
      peso: 4,
      uso: 'Directo, alertas, penalizaciones y 404.',
    },
  ];

  protected readonly tokensAuxiliares: readonly MuestraTokenAuxiliarEd1[] = [
    {
      nombre: 'Tolerancia óptima (±0,5 s)',
      valor: '#9EC7A8',
      regla: 'Indicador de margen reglamentario sobre fondo tinta #141816 (contraste WCAG AA).',
      clase: 'guia__token--ok',
    },
    {
      nombre: 'Fuera de tolerancia (> ±0,5 s)',
      valor: '#E3A0A8',
      regla: 'Aviso de penalización o desvío sobre fondo tinta #141816 (contraste WCAG AA).',
      clase: 'guia__token--fuera',
    },
    {
      nombre: 'Filete divisorio tinta (14%)',
      valor: 'rgba(20, 24, 22, 0.14)',
      regla: 'Divisores internos y rejillas sutiles de tablas y fichas.',
      clase: 'guia__token--filete',
    },
    {
      nombre: 'Resaltado líder cuero (10%)',
      valor: 'rgba(163, 106, 58, 0.10)',
      regla: 'Tinte exclusivo para destacar la primera posición en clasificación.',
      clase: 'guia__token--lider',
    },
  ];

  protected readonly escalaTipografica: readonly MuestraTipografiaEd1[] = [
    {
      nivel: 'Display',
      familia: 'Archivo Expanded (wdth 125) · 32–72px · 800',
      tamano: '0.95',
      clase: 'guia__display',
      ejemplo: 'Rally Histórico de Regularidad',
    },
    {
      nivel: 'H2',
      familia: 'Archivo SemiExpanded (wdth 112) · 24–36px · 700',
      tamano: '1.05',
      clase: 'guia__h2',
      ejemplo: 'Laca, piel y metal',
    },
    {
      nivel: 'H3',
      familia: 'Archivo · 21px · 600',
      tamano: '1.2',
      clase: 'guia__h3',
      ejemplo: 'Subida al Puerto de Navacerrada',
    },
    {
      nivel: 'Cuerpo',
      familia: 'Archivo · 16px · 400',
      tamano: '1.55',
      clase: 'guia__cuerpo',
      ejemplo: 'Salida del tramo 3 a las 09:40. Media impuesta: 42 km/h. Buena ruta.',
    },
    {
      nivel: 'Etiqueta',
      familia: 'Archivo Condensed (wdth 75) · 14px · 600',
      tamano: '1.3',
      clase: 'etiqueta-ed1 numero-tabular',
      ejemplo: 'Dorsal 14, parcial 14,20 km, desviación +0,1 s',
    },
  ];

  protected readonly clasificacion: readonly FilaClasificacion[] = [
    {
      posicion: '1',
      dorsal: '14',
      equipo: 'M. Valdés / C. Serrano',
      vehiculo: 'Porsche 911 Carrera RS',
      desviacion: '0.2 s',
      esLider: true,
      penalizado: false,
    },
    {
      posicion: '2',
      dorsal: '27',
      equipo: 'A. Prieto / E. Navarro',
      vehiculo: 'Lancia Fulvia Coupé HF',
      desviacion: '0.5 s',
      esLider: false,
      penalizado: false,
    },
    {
      posicion: '3',
      dorsal: '42',
      equipo: 'J. Morales / R. Gil',
      vehiculo: 'Alfa Romeo Giulia GTA',
      desviacion: '1.8 s',
      esLider: false,
      penalizado: true,
    },
  ];
}
