// ── Tipos del motor de cálculo (espejo del backend) ─────────────────────────

export type ModoHoras = 'parametrico' | 'experto';
export type AcabadoSPI =
  | 'A1' | 'A2' | 'A3'
  | 'B1' | 'B2' | 'B3'
  | 'C1' | 'C2' | 'C3'
  | 'D1' | 'D2' | 'D3';
export type Tolerancia = 'normal' | 'fina' | 'muy_fina';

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

export interface DesgloseMolde {
  horas: HorasProceso;
  c_diseno: number;
  c_material: {
    portamolde: number;
    acero_cavidad: number;
    componentes_normalizados: number;
    canal_caliente: number;
    total: number;
  };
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
  c_acabado: {
    pulido: number;
    recargo_tolerancia: number;
    total: number;
  };
  c_montaje: number;
  c_pruebas: number;
  c_molde_subtotal: number;
  overhead_eur: number;
  margen_eur: number;
  c_molde_total: number;
}

export interface DesglosePieza {
  t_enfriamiento_s: number;
  t_ciclo_s: number;
  piezas_hora: number;
  c_resina: number;
  c_maquina: number;
  c_mano_obra: number;
  c_amortizacion_molde: number;
  c_pieza_total: number;
}

export interface ResultadoCompleto {
  desglose_molde: DesgloseMolde;
  desglose_pieza: DesglosePieza;
  snapshot: {
    modo_horas: string;
    acero: { designacion: string; precio_kg_eur: number };
    resina: { abreviatura: string; precio_kg_eur: number };
    tarifas: Record<string, number>;
    factores: Record<string, number>;
  };
}

// ── Tipos para la lista y el detalle (presupuestos guardados en BD) ──────────

export interface PresupuestoResumen {
  id: number;
  pieza_nombre: string;
  proyecto_nombre: string;
  resina_abreviatura: string;
  acero_designacion: string;
  n_cavidades: number;
  coste_molde_eur: number;
  coste_pieza_eur: number;
  fecha: string;
}

export interface PresupuestoDetalle extends PresupuestoResumen {
  volumen_produccion: number;
  margen_pct: number;
  espesor_max_mm?: number;
  bbox_x_mm?: number;
  bbox_y_mm?: number;
  bbox_z_mm?: number;
  acabado_spi?: string;
  tolerancia?: string;
  desglose_json?: ResultadoCompleto;
}
