import api from './api';

// ── Tipos ────────────────────────────────────────────────────────────────────

export interface TarifaProceso {
  id: number; proceso: string; tarifa_eur_hora: number;
  descripcion: string; fuente: string; fecha: string;
}

export interface HistorialTarifa {
  id: number; tarifa_id: number; tarifa_anterior: number; tarifa_nueva: number;
  fecha_cambio: string; motivo: string; fuente_nueva: string;
}

export interface FactorRecargo {
  id: number; clave: string; valor: number;
  descripcion: string; fuente: string; fecha: string;
}

export interface HistorialFactor {
  id: number; factor_id: number; valor_anterior: number; valor_nuevo: number;
  fecha_cambio: string; motivo: string; fuente_nueva: string;
}

export interface MaterialResina {
  id: number; nombre: string; abreviatura: string; densidad_g_cm3: number;
  difusividad_termica_m2s: number; temp_masa_c: number; temp_molde_c: number;
  temp_expulsion_c: number; precio_kg_eur: number; fuente: string; fecha_actualizacion: string;
}

export interface MaterialAcero {
  id: number; designacion: string; norma: string; precio_kg_eur: number;
  densidad_g_cm3: number; uso: string; fuente: string; fecha: string;
}

export interface ResultadoSensibilidad {
  c_molde_base: number;
  presupuesto_id: number;
  resultados: {
    tipo: 'factor' | 'tarifa'; clave: string;
    delta_mas_pct: number; delta_menos_pct: number;
  }[];
}

// ── Tarifas ───────────────────────────────────────────────────────────────────

export const listarTarifas = async (): Promise<TarifaProceso[]> => {
  const { data } = await api.get<{ ok: boolean; datos: TarifaProceso[] }>('/tarifas');
  return data.datos;
};

export const actualizarTarifa = async (
  id: number,
  body: { tarifa_eur_hora: number; fuente: string; motivo: string }
): Promise<void> => {
  await api.put(`/tarifas/${id}`, body);
};

export const historialTarifa = async (id: number): Promise<HistorialTarifa[]> => {
  const { data } = await api.get<{ ok: boolean; datos: HistorialTarifa[] }>(`/tarifas/${id}/historial`);
  return data.datos;
};

// ── Factores ──────────────────────────────────────────────────────────────────

export const listarFactores = async (): Promise<FactorRecargo[]> => {
  const { data } = await api.get<{ ok: boolean; datos: FactorRecargo[] }>('/factores');
  return data.datos;
};

export const actualizarFactor = async (
  id: number,
  body: { valor: number; fuente: string; motivo: string }
): Promise<void> => {
  await api.put(`/factores/${id}`, body);
};

export const historialFactor = async (id: number): Promise<HistorialFactor[]> => {
  const { data } = await api.get<{ ok: boolean; datos: HistorialFactor[] }>(`/factores/${id}/historial`);
  return data.datos;
};

// ── Materiales resina ─────────────────────────────────────────────────────────

export const listarResinas = async (): Promise<MaterialResina[]> => {
  const { data } = await api.get<{ ok: boolean; datos: MaterialResina[] }>('/materiales');
  return data.datos;
};

export const crearResina = async (d: Omit<MaterialResina, 'id' | 'fecha_actualizacion'>): Promise<void> => {
  await api.post('/materiales', d);
};

export const actualizarResina = async (
  id: number, d: Omit<MaterialResina, 'id' | 'fecha_actualizacion'>
): Promise<void> => {
  await api.put(`/materiales/${id}`, d);
};

export const eliminarResina = async (id: number): Promise<void> => {
  await api.delete(`/materiales/${id}`);
};

// ── Materiales acero ──────────────────────────────────────────────────────────

export const listarAceros = async (): Promise<MaterialAcero[]> => {
  const { data } = await api.get<{ ok: boolean; datos: MaterialAcero[] }>('/aceros');
  return data.datos;
};

export const crearAcero = async (d: Omit<MaterialAcero, 'id' | 'fecha'>): Promise<void> => {
  await api.post('/aceros', d);
};

export const actualizarAcero = async (
  id: number, d: Omit<MaterialAcero, 'id' | 'fecha'>
): Promise<void> => {
  await api.put(`/aceros/${id}`, d);
};

export const eliminarAcero = async (id: number): Promise<void> => {
  await api.delete(`/aceros/${id}`);
};

// ── Análisis de sensibilidad ──────────────────────────────────────────────────

export const ejecutarSensibilidad = async (presupuesto_id: number): Promise<ResultadoSensibilidad> => {
  const { data } = await api.post<{ ok: boolean; datos: ResultadoSensibilidad }>(
    '/admin/sensibilidad', { presupuesto_id }
  );
  return data.datos;
};
