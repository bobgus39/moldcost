import { pool } from '../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface MaterialResina {
  id: number;
  nombre: string;
  abreviatura: string;
  densidad_g_cm3: number;
  difusividad_termica_m2s: number;
  temp_masa_c: number;
  temp_molde_c: number;
  temp_expulsion_c: number;
  precio_kg_eur: number;
  fuente: string;
  fecha_actualizacion: string;
}

export async function obtenerTodos(): Promise<MaterialResina[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM materiales_resina ORDER BY nombre'
  );
  return rows as MaterialResina[];
}

export async function obtenerPorId(id: number): Promise<MaterialResina | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM materiales_resina WHERE id = ?', [id]
  );
  return (rows[0] as MaterialResina) ?? null;
}

export async function crear(datos: Omit<MaterialResina, 'id' | 'fecha_actualizacion'>): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO materiales_resina
       (nombre, abreviatura, densidad_g_cm3, difusividad_termica_m2s,
        temp_masa_c, temp_molde_c, temp_expulsion_c, precio_kg_eur, fuente)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [datos.nombre, datos.abreviatura, datos.densidad_g_cm3, datos.difusividad_termica_m2s,
     datos.temp_masa_c, datos.temp_molde_c, datos.temp_expulsion_c, datos.precio_kg_eur, datos.fuente]
  );
  return result.insertId;
}

export async function actualizar(id: number, datos: Omit<MaterialResina, 'id' | 'fecha_actualizacion'>): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE materiales_resina
     SET nombre=?, abreviatura=?, densidad_g_cm3=?, difusividad_termica_m2s=?,
         temp_masa_c=?, temp_molde_c=?, temp_expulsion_c=?, precio_kg_eur=?, fuente=?
     WHERE id=?`,
    [datos.nombre, datos.abreviatura, datos.densidad_g_cm3, datos.difusividad_termica_m2s,
     datos.temp_masa_c, datos.temp_molde_c, datos.temp_expulsion_c, datos.precio_kg_eur, datos.fuente, id]
  );
  return result.affectedRows > 0;
}

export async function eliminar(id: number): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM materiales_resina WHERE id = ?', [id]
  );
  return result.affectedRows > 0;
}
