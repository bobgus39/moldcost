import { pool } from '../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export type AcabadoSPI = 'A1'|'A2'|'A3'|'B1'|'B2'|'B3'|'C1'|'C2'|'C3'|'D1'|'D2'|'D3';
export type Tolerancia = 'normal' | 'fina' | 'muy_fina';

export interface Pieza {
  id: number;
  proyecto_id: number;
  nombre: string;
  masa_g: number;
  espesor_max_mm: number;
  volumen_cm3: number;
  bbox_x_mm: number;
  bbox_y_mm: number;
  bbox_z_mm: number;
  material_resina_id: number;
  acabado_spi: AcabadoSPI;
  tolerancia: Tolerancia;
}

export async function obtenerTodas(): Promise<Pieza[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.*, mr.nombre AS material_nombre, mr.abreviatura
     FROM piezas p
     JOIN materiales_resina mr ON mr.id = p.material_resina_id
     ORDER BY p.id DESC`
  );
  return rows as Pieza[];
}

export async function obtenerPorId(id: number): Promise<Pieza | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.*, mr.nombre AS material_nombre, mr.abreviatura,
            mr.densidad_g_cm3, mr.difusividad_termica_m2s,
            mr.temp_masa_c, mr.temp_molde_c, mr.temp_expulsion_c, mr.precio_kg_eur
     FROM piezas p
     JOIN materiales_resina mr ON mr.id = p.material_resina_id
     WHERE p.id = ?`,
    [id]
  );
  return (rows[0] as Pieza) ?? null;
}

export async function obtenerPorProyecto(proyectoId: number): Promise<Pieza[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.*, mr.nombre AS material_nombre, mr.abreviatura
     FROM piezas p
     JOIN materiales_resina mr ON mr.id = p.material_resina_id
     WHERE p.proyecto_id = ?
     ORDER BY p.nombre`,
    [proyectoId]
  );
  return rows as Pieza[];
}

export async function crear(datos: Omit<Pieza, 'id'>): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO piezas
       (proyecto_id, nombre, masa_g, espesor_max_mm, volumen_cm3,
        bbox_x_mm, bbox_y_mm, bbox_z_mm, material_resina_id, acabado_spi, tolerancia)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [datos.proyecto_id, datos.nombre, datos.masa_g, datos.espesor_max_mm, datos.volumen_cm3,
     datos.bbox_x_mm, datos.bbox_y_mm, datos.bbox_z_mm,
     datos.material_resina_id, datos.acabado_spi, datos.tolerancia]
  );
  return result.insertId;
}

export async function actualizar(id: number, datos: Omit<Pieza, 'id'>): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE piezas
     SET proyecto_id=?, nombre=?, masa_g=?, espesor_max_mm=?, volumen_cm3=?,
         bbox_x_mm=?, bbox_y_mm=?, bbox_z_mm=?, material_resina_id=?, acabado_spi=?, tolerancia=?
     WHERE id=?`,
    [datos.proyecto_id, datos.nombre, datos.masa_g, datos.espesor_max_mm, datos.volumen_cm3,
     datos.bbox_x_mm, datos.bbox_y_mm, datos.bbox_z_mm,
     datos.material_resina_id, datos.acabado_spi, datos.tolerancia, id]
  );
  return result.affectedRows > 0;
}

export async function eliminar(id: number): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM piezas WHERE id = ?', [id]
  );
  return result.affectedRows > 0;
}
