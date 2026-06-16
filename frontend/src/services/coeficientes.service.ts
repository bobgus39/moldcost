import api from './api';
import type {
  ActualizarCoeficienteDto,
  Coeficiente,
  HistorialCoeficiente,
} from '../types/coeficiente.types';

export async function listarCoeficientes(): Promise<Coeficiente[]> {
  const { data } = await api.get<{ ok: boolean; datos: Coeficiente[] }>('/coeficientes');
  return data.datos;
}

export async function actualizarCoeficiente(id: number, dto: ActualizarCoeficienteDto): Promise<void> {
  await api.put(`/coeficientes/${id}`, dto);
}

export async function obtenerHistorial(id: number): Promise<HistorialCoeficiente[]> {
  const { data } = await api.get<{ ok: boolean; datos: HistorialCoeficiente[] }>(
    `/coeficientes/${id}/historial`
  );
  return data.datos;
}
