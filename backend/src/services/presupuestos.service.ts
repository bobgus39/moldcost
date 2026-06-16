import { pool } from '../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import * as materialesService from './materiales.service';
import * as acerosService from './aceros.service';
import * as tarifasService from './tarifas.service';
import * as factoresService from './factores.service';
import * as piezasService from './piezas.service';
import { calcularPresupuestoCompleto } from './calculadora';
import type { ModoHoras } from './calculadora';

export interface EntradaPresupuesto {
  pieza_id: number;
  material_acero_id: number;
  n_cavidades: number;
  volumen_produccion: number;
  margen_pct: number;
  // Parámetros opcionales — valores por defecto razonables si no se suministran
  modo_horas?: ModoHoras;
  complejidad?: number;
  n_correderas?: number;
  canal_caliente?: boolean;
}

export async function obtenerTodos() {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT pr.*, pz.nombre AS pieza_nombre,
            py.nombre AS proyecto_nombre,
            mr.abreviatura AS resina_abreviatura,
            ma.designacion AS acero_designacion
     FROM presupuestos pr
     JOIN piezas pz         ON pz.id = pr.pieza_id
     JOIN proyectos py       ON py.id = pr.proyecto_id
     JOIN materiales_resina mr ON mr.id = pz.material_resina_id
     JOIN materiales_acero  ma ON ma.id = pr.material_acero_id
     ORDER BY pr.fecha DESC`
  );
  return rows;
}

export async function obtenerPorId(id: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT pr.*, pz.nombre AS pieza_nombre, pz.espesor_max_mm, pz.volumen_cm3,
            pz.bbox_x_mm, pz.bbox_y_mm, pz.bbox_z_mm, pz.acabado_spi, pz.tolerancia,
            py.nombre AS proyecto_nombre,
            mr.abreviatura AS resina_abreviatura,
            ma.designacion AS acero_designacion
     FROM presupuestos pr
     JOIN piezas pz         ON pz.id = pr.pieza_id
     JOIN proyectos py       ON py.id = pr.proyecto_id
     JOIN materiales_resina mr ON mr.id = pz.material_resina_id
     JOIN materiales_acero  ma ON ma.id = pr.material_acero_id
     WHERE pr.id = ?`,
    [id]
  );
  if (!rows[0]) return null;

  const fila = rows[0] as Record<string, unknown>;
  if (typeof fila.desglose_json === 'string') {
    fila.desglose_json = JSON.parse(fila.desglose_json);
  }
  return fila;
}

export async function calcularYGuardar(entrada: EntradaPresupuesto) {
  const pieza = await piezasService.obtenerPorId(entrada.pieza_id);
  if (!pieza) throw Object.assign(new Error('Pieza no encontrada'), { statusCode: 404 });

  const resina = await materialesService.obtenerPorId(pieza.material_resina_id);
  if (!resina) throw Object.assign(new Error('Material de resina no encontrado'), { statusCode: 404 });

  const acero = await acerosService.obtenerPorId(entrada.material_acero_id);
  if (!acero) throw Object.assign(new Error('Acero de molde no encontrado'), { statusCode: 404 });

  const [tarifas, factores] = await Promise.all([
    tarifasService.obtenerMapa(),
    factoresService.obtenerMapa(),
  ]);

  const resultado = calcularPresupuestoCompleto(
    {
      modo_horas:    entrada.modo_horas ?? 'parametrico',
      bbox_x_mm:     pieza.bbox_x_mm,
      bbox_y_mm:     pieza.bbox_y_mm,
      bbox_z_mm:     pieza.bbox_z_mm,
      complejidad:   entrada.complejidad ?? 5,
      n_correderas:  entrada.n_correderas ?? 0,
      acabado_spi:   pieza.acabado_spi,
      tolerancia:    pieza.tolerancia,
      n_cavidades:   entrada.n_cavidades,
      canal_caliente: entrada.canal_caliente ?? false,
      acero,
      tarifas,
      factores,
      margen_pct:    entrada.margen_pct,
    },
    {
      masa_pieza_g:           pieza.masa_g,
      masa_colada_g:          0,
      espesor_max_mm:         pieza.espesor_max_mm,
      resina,
      n_cavidades:            entrada.n_cavidades,
      t_inyeccion_s:          3,
      t_apertura_s:           factores['t_apertura_expulsion_cierre_s'] ?? 6,
      tarifa_maquina_eur_h:   tarifas['prueba_inyeccion'] ?? 90,
      tarifa_mano_obra_eur_h: 18,
      operarios_por_maquina:  0.5,
      N_total_piezas:         entrada.volumen_produccion,
      merma_decimal:          factores['merma_canal_colada'] ?? 0.05,
    }
  );

  const proyecto_id = Number((pieza as unknown as Record<string, unknown>)['proyecto_id']) || 0;

  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO presupuestos
       (proyecto_id, pieza_id, material_acero_id, n_cavidades, volumen_produccion,
        margen_pct, coste_molde_eur, coste_pieza_eur, desglose_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      proyecto_id,
      entrada.pieza_id,
      entrada.material_acero_id,
      entrada.n_cavidades,
      entrada.volumen_produccion,
      entrada.margen_pct,
      resultado.desglose_molde.c_molde_total,
      resultado.desglose_pieza.c_pieza_total,
      JSON.stringify(resultado),
    ]
  );

  return { id: res.insertId, ...resultado };
}

export interface DatosGuardarDesdeCalculo {
  nombre_pieza: string;
  masa_g: number;
  espesor_max_mm: number;
  volumen_cm3?: number;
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
  desglose_json: Record<string, unknown>;
}

export async function guardarDesdeCalculo(datos: DatosGuardarDesdeCalculo): Promise<number> {
  // Upsert "Calculadora rápida" project
  const [proyRows] = await pool.query<RowDataPacket[]>(
    "SELECT id FROM proyectos WHERE nombre = 'Calculadora rápida' LIMIT 1"
  );
  let proyecto_id: number;
  if (proyRows.length > 0) {
    proyecto_id = proyRows[0].id as number;
  } else {
    const [pr] = await pool.query<ResultSetHeader>(
      "INSERT INTO proyectos (nombre) VALUES ('Calculadora rápida')"
    );
    proyecto_id = pr.insertId;
  }

  // Insert pieza
  const [piezaRes] = await pool.query<ResultSetHeader>(
    `INSERT INTO piezas
       (proyecto_id, nombre, masa_g, espesor_max_mm, volumen_cm3,
        bbox_x_mm, bbox_y_mm, bbox_z_mm, material_resina_id, acabado_spi, tolerancia)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      proyecto_id, datos.nombre_pieza, datos.masa_g, datos.espesor_max_mm,
      datos.volumen_cm3 ?? 0, datos.bbox_x_mm, datos.bbox_y_mm, datos.bbox_z_mm,
      datos.material_resina_id, datos.acabado_spi, datos.tolerancia,
    ]
  );

  // Insert presupuesto
  const [presRes] = await pool.query<ResultSetHeader>(
    `INSERT INTO presupuestos
       (proyecto_id, pieza_id, material_acero_id, n_cavidades, volumen_produccion,
        margen_pct, coste_molde_eur, coste_pieza_eur, desglose_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      proyecto_id, piezaRes.insertId, datos.material_acero_id, datos.n_cavidades,
      datos.volumen_produccion, datos.margen_pct,
      datos.coste_molde_eur, datos.coste_pieza_eur,
      JSON.stringify(datos.desglose_json),
    ]
  );

  return presRes.insertId;
}

export async function eliminar(id: number): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM presupuestos WHERE id = ?', [id]
  );
  return result.affectedRows > 0;
}
