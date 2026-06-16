import { pool } from '../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface MaterialAcero {
  id: number;
  designacion: string;
  norma: string;
  precio_kg_eur: number;
  densidad_g_cm3: number;
  uso: string;
  fuente: string;
  fecha: string;
}

export async function obtenerTodos(): Promise<MaterialAcero[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM materiales_acero ORDER BY designacion'
  );
  return rows as MaterialAcero[];
}

export async function obtenerPorId(id: number): Promise<MaterialAcero | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM materiales_acero WHERE id = ?', [id]
  );
  return (rows[0] as MaterialAcero) ?? null;
}

export async function crear(datos: Omit<MaterialAcero, 'id' | 'fecha'>): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO materiales_acero (designacion, norma, precio_kg_eur, densidad_g_cm3, uso, fuente)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [datos.designacion, datos.norma, datos.precio_kg_eur, datos.densidad_g_cm3, datos.uso, datos.fuente]
  );
  return result.insertId;
}

export async function actualizar(id: number, datos: Omit<MaterialAcero, 'id' | 'fecha'>): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE materiales_acero
     SET designacion=?, norma=?, precio_kg_eur=?, densidad_g_cm3=?, uso=?, fuente=?
     WHERE id=?`,
    [datos.designacion, datos.norma, datos.precio_kg_eur, datos.densidad_g_cm3, datos.uso, datos.fuente, id]
  );
  return result.affectedRows > 0;
}

export async function eliminar(id: number): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM materiales_acero WHERE id = ?', [id]
  );
  return result.affectedRows > 0;
}
