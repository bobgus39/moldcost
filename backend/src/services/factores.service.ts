import { pool } from '../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface FactorRecargo {
  id: number;
  clave: string;
  valor: number;
  descripcion: string;
  fuente: string;
  fecha: string;
}

export interface HistorialFactor {
  id: number;
  factor_id: number;
  valor_anterior: number;
  valor_nuevo: number;
  fecha_cambio: string;
  motivo: string;
  fuente_nueva: string;
}

export async function obtenerTodos(): Promise<FactorRecargo[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM factores_recargo ORDER BY clave'
  );
  return rows as FactorRecargo[];
}

export async function obtenerPorId(id: number): Promise<FactorRecargo | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM factores_recargo WHERE id = ?', [id]
  );
  return (rows[0] as FactorRecargo) ?? null;
}

// Devuelve mapa clave→valor para el motor de cálculo
export async function obtenerMapa(): Promise<Record<string, number>> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT clave, valor FROM factores_recargo'
  );
  return Object.fromEntries(
    (rows as { clave: string; valor: number }[]).map(r => [r.clave, r.valor])
  );
}

export async function actualizar(
  id: number,
  datos: { valor: number; fuente: string; motivo: string }
): Promise<boolean> {
  const actual = await obtenerPorId(id);
  if (!actual) return false;

  await pool.query(
    `INSERT INTO historial_factor (factor_id, valor_anterior, valor_nuevo, motivo, fuente_nueva)
     VALUES (?, ?, ?, ?, ?)`,
    [id, actual.valor, datos.valor, datos.motivo, datos.fuente]
  );

  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE factores_recargo SET valor=?, fuente=? WHERE id=?',
    [datos.valor, datos.fuente, id]
  );
  return result.affectedRows > 0;
}

export async function obtenerHistorial(factorId: number): Promise<HistorialFactor[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM historial_factor WHERE factor_id=? ORDER BY fecha_cambio DESC',
    [factorId]
  );
  return rows as HistorialFactor[];
}
