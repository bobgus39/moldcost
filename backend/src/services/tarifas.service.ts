import { pool } from '../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface TarifaProceso {
  id: number;
  proceso: string;
  tarifa_eur_hora: number;
  descripcion: string;
  fuente: string;
  fecha: string;
}

export interface HistorialTarifa {
  id: number;
  tarifa_id: number;
  tarifa_anterior: number;
  tarifa_nueva: number;
  fecha_cambio: string;
  motivo: string;
  fuente_nueva: string;
}

export async function obtenerTodas(): Promise<TarifaProceso[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM tarifas_proceso ORDER BY proceso'
  );
  return rows as TarifaProceso[];
}

export async function obtenerPorId(id: number): Promise<TarifaProceso | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM tarifas_proceso WHERE id = ?', [id]
  );
  return (rows[0] as TarifaProceso) ?? null;
}

// Devuelve mapa proceso→tarifa para el motor de cálculo
export async function obtenerMapa(): Promise<Record<string, number>> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT proceso, tarifa_eur_hora FROM tarifas_proceso'
  );
  return Object.fromEntries(
    (rows as { proceso: string; tarifa_eur_hora: number }[]).map(r => [r.proceso, r.tarifa_eur_hora])
  );
}

export async function actualizar(
  id: number,
  datos: { tarifa_eur_hora: number; fuente: string; motivo: string }
): Promise<boolean> {
  const actual = await obtenerPorId(id);
  if (!actual) return false;

  await pool.query(
    `INSERT INTO historial_tarifa (tarifa_id, tarifa_anterior, tarifa_nueva, motivo, fuente_nueva)
     VALUES (?, ?, ?, ?, ?)`,
    [id, actual.tarifa_eur_hora, datos.tarifa_eur_hora, datos.motivo, datos.fuente]
  );

  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE tarifas_proceso SET tarifa_eur_hora=?, fuente=? WHERE id=?',
    [datos.tarifa_eur_hora, datos.fuente, id]
  );
  return result.affectedRows > 0;
}

export async function obtenerHistorial(tarifaId: number): Promise<HistorialTarifa[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM historial_tarifa WHERE tarifa_id=? ORDER BY fecha_cambio DESC',
    [tarifaId]
  );
  return rows as HistorialTarifa[];
}
