import api from './api';
import type {
  PresupuestoDetalle,
  PresupuestoResumen,
  ResultadoCompleto,
} from '../types/presupuesto.types';

export interface DatosGuardar {
  nombre_pieza: string;
  masa_g: number;
  espesor_max_mm: number;
  volumen_cm3: number;
  bbox_x_mm: number;
  bbox_y_mm: number;
  bbox_z_mm: number;
  material_resina_id: number;
  material_acero_id: number;
  acabado_spi: string;
  tolerancia: string;
  n_cavidades: number;
  volumen_produccion: number;
  margen_pct: number;
  coste_molde_eur: number;
  coste_pieza_eur: number;
  desglose_json: ResultadoCompleto;
}

export async function listarPresupuestos(): Promise<PresupuestoResumen[]> {
  const { data } = await api.get<{ ok: boolean; datos: PresupuestoResumen[] }>('/presupuestos');
  return data.datos;
}

export async function obtenerPresupuesto(id: number): Promise<PresupuestoDetalle> {
  const { data } = await api.get<{ ok: boolean; datos: PresupuestoDetalle }>(`/presupuestos/${id}`);
  return data.datos;
}

export async function calcularCompleto(payload: Record<string, unknown>): Promise<ResultadoCompleto> {
  const { data } = await api.post<{ ok: boolean; datos: ResultadoCompleto }>('/presupuesto-completo', payload);
  return data.datos;
}

export async function eliminarPresupuesto(id: number): Promise<void> {
  await api.delete(`/presupuestos/${id}`);
}

export async function guardarCalculo(datos: DatosGuardar): Promise<number> {
  const { data } = await api.post<{ ok: boolean; datos: { id: number } }>(
    '/presupuestos/guardar',
    datos
  );
  return data.datos.id;
}
