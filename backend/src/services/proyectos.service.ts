import { pool } from '../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface Proyecto {
  id: number;
  nombre: string;
  cliente: string | null;
  fecha_creacion: string;
  notas: string | null;
}

export async function obtenerTodos(): Promise<Proyecto[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM proyectos ORDER BY fecha_creacion DESC'
  );
  return rows as Proyecto[];
}

export async function obtenerPorId(id: number): Promise<Proyecto | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM proyectos WHERE id = ?', [id]
  );
  return (rows[0] as Proyecto) ?? null;
}

export async function crear(datos: Pick<Proyecto, 'nombre' | 'cliente' | 'notas'>): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO proyectos (nombre, cliente, notas) VALUES (?, ?, ?)',
    [datos.nombre, datos.cliente ?? null, datos.notas ?? null]
  );
  return result.insertId;
}

export async function actualizar(id: number, datos: Pick<Proyecto, 'nombre' | 'cliente' | 'notas'>): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE proyectos SET nombre=?, cliente=?, notas=? WHERE id=?',
    [datos.nombre, datos.cliente ?? null, datos.notas ?? null, id]
  );
  return result.affectedRows > 0;
}

export async function eliminar(id: number): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM proyectos WHERE id = ?', [id]
  );
  return result.affectedRows > 0;
}
