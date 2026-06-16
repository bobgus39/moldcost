// ================================================================
// Tipos del motor de cálculo de moldes de inyección
// ================================================================

export type ModoHoras = 'parametrico' | 'experto';

export type AcabadoSPI =
  | 'A1' | 'A2' | 'A3'   // espejo (diamante)
  | 'B1' | 'B2' | 'B3'   // semilustrado
  | 'C1' | 'C2' | 'C3'   // mate (granallado)
  | 'D1' | 'D2' | 'D3';  // texturizado

export type Tolerancia = 'normal' | 'fina' | 'muy_fina';

// ── Horas por proceso ────────────────────────────────────────

export interface HorasProceso {
  diseno: number;
  fresado: number;
  torneado: number;
  taladrado_refrigeracion: number;
  edm_penetracion: number;
  edm_hilo: number;
  rectificado: number;
  pulido: number;
  montaje: number;
  pruebas: number;
}

// ── Datos de materiales (subset necesario, sin depender de DB) ─

export interface DatosAcero {
  id?: number;
  designacion: string;
  precio_kg_eur: number;
  densidad_g_cm3: number;
}

export interface DatosResina {
  id?: number;
  abreviatura: string;
  densidad_g_cm3: number;
  /** m²/s  (orden de magnitud 1e-7) */
  difusividad_termica_m2s: number;
  temp_masa_c: number;
  temp_molde_c: number;
  temp_expulsion_c: number;
  precio_kg_eur: number;
}

// ── Entrada del módulo molde ─────────────────────────────────

export interface EntradaMolde {
  modo_horas: ModoHoras;

  /** Bounding box de la pieza en mm (siempre necesario para C_material) */
  bbox_x_mm: number;
  bbox_y_mm: number;
  bbox_z_mm: number;

  /** Solo modo 'parametrico': índice 1-10 */
  complejidad?: number;
  /** Solo modo 'parametrico': número de correderas/colapsables */
  n_correderas?: number;

  /** Solo modo 'experto': horas conocidas por el proyectista */
  horas_experto?: Partial<HorasProceso>;

  acabado_spi: AcabadoSPI;
  tolerancia: Tolerancia;
  n_cavidades: number;
  /** Si true se añade coste de canal caliente (precio_drop × n_cav) */
  canal_caliente: boolean;

  acero: DatosAcero;
  /** Mapa proceso→€/h de tarifas_proceso */
  tarifas: Record<string, number>;
  /** Mapa clave→valor de factores_recargo */
  factores: Record<string, number>;
  /** Margen comercial en % */
  margen_pct: number;
}

// ── Desglose del coste del molde ─────────────────────────────

export interface DesgloseMolde {
  // Horas efectivamente aplicadas
  horas: HorasProceso;

  // C_diseño
  c_diseno: number;

  // C_material
  c_material: {
    portamolde: number;
    acero_cavidad: number;
    componentes_normalizados: number;
    canal_caliente: number;
    total: number;
  };

  // C_mecanizado con recargo de tolerancia
  c_mecanizado: {
    fresado: number;
    torneado: number;
    taladrado_refrigeracion: number;
    edm_penetracion: number;
    edm_hilo: number;
    rectificado: number;
    subtotal: number;
    recargo_tolerancia: number;
    total: number;
  };

  // C_acabado con recargo de tolerancia
  c_acabado: {
    pulido: number;
    recargo_tolerancia: number;
    total: number;
  };

  c_montaje: number;
  c_pruebas: number;

  /** Suma de los 6 componentes sin overhead ni margen */
  c_molde_subtotal: number;
  overhead_eur: number;
  margen_eur: number;
  /** Precio final:  c_molde_subtotal × (1+overhead) × (1+margen) */
  c_molde_total: number;
}

// ── Entrada del módulo pieza ─────────────────────────────────

export interface EntradaPieza {
  masa_pieza_g: number;
  /** Masa del canal de colada compartido entre todas las cavidades; 0 = canal caliente */
  masa_colada_g: number;
  espesor_max_mm: number;
  resina: DatosResina;
  n_cavidades: number;
  /** Tiempo de inyección (llenado + compactación) en segundos */
  t_inyeccion_s: number;
  /** Tiempo apertura + expulsión + cierre en segundos */
  t_apertura_s: number;
  tarifa_maquina_eur_h: number;
  tarifa_mano_obra_eur_h: number;
  /** Fracción de operario por máquina (ej. 0.5 = un operario por 2 máquinas) */
  operarios_por_maquina: number;
  c_molde_total: number;
  N_total_piezas: number;
  merma_decimal: number;
}

// ── Desglose del coste por pieza ─────────────────────────────

export interface DesglosePieza {
  // Ciclo
  t_enfriamiento_s: number;
  t_ciclo_s: number;
  piezas_hora: number;
  // Partidas
  c_resina: number;
  c_maquina: number;
  c_mano_obra: number;
  c_amortizacion_molde: number;
  c_pieza_total: number;
}

// ── Resultado combinado ──────────────────────────────────────

export interface ResultadoCompleto {
  desglose_molde: DesgloseMolde;
  desglose_pieza: DesglosePieza;
  snapshot: {
    modo_horas: ModoHoras;
    acero: DatosAcero;
    resina: DatosResina;
    tarifas: Record<string, number>;
    factores: Record<string, number>;
  };
}

// ── Error de validación ──────────────────────────────────────

export class ErrorCalculo extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorCalculo';
  }
}
