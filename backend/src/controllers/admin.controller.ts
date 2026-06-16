import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';
import * as acerosService    from '../services/aceros.service';
import * as tarifasService   from '../services/tarifas.service';
import * as factoresService  from '../services/factores.service';
import { calcularMolde } from '../services/calculadora';
import type { EntradaMolde, HorasProceso, AcabadoSPI, Tolerancia } from '../services/calculadora/types';

// Coeficientes que se someten a análisis de sensibilidad (±20%)
const CLAVES_FACTOR = [
  'overhead_produccion',
  'precio_kg_portamolde_eur', 'factor_altura_portamolde', 'factor_bloque_cavidad',
  'k_base_diseno', 'k_cav_diseno',
  'k_fresado_A', 'k_edm_pen_A', 'k_edm_hilo_A',
  'h_pulido_A_cm2', 'h_pulido_B_cm2',
  'k_montaje', 'k_pruebas',
  'factor_tolerancia_fina', 'factor_tolerancia_muy_fina',
  'factor_componentes_normalizados',
] as const;

const CLAVES_TARIFA = [
  'diseno_cad_cam', 'fresado_cnc_3ejes', 'torneado_cnc',
  'edm_penetracion', 'edm_hilo', 'pulido_manual', 'montaje_ajuste', 'prueba_inyeccion',
] as const;

export async function sensibilidad(req: Request, res: Response, next: NextFunction) {
  try {
    const { presupuesto_id } = req.body as { presupuesto_id: number };

    // Cargar presupuesto + pieza
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT pr.n_cavidades, pr.margen_pct, pr.material_acero_id,
              pr.coste_molde_eur, pr.desglose_json,
              pz.bbox_x_mm, pz.bbox_y_mm, pz.bbox_z_mm,
              pz.acabado_spi, pz.tolerancia
       FROM presupuestos pr
       JOIN piezas pz ON pz.id = pr.pieza_id
       WHERE pr.id = ?`,
      [presupuesto_id]
    );
    if (!rows[0]) {
      res.status(404).json({ ok: false, mensaje: 'Presupuesto no encontrado' });
      return;
    }

    const p = rows[0] as Record<string, unknown>;
    const raw = p.desglose_json;
    const desglose = (typeof raw === 'string' ? JSON.parse(raw) : raw) as {
      desglose_molde: { horas: HorasProceso; c_molde_total: number; c_material: { canal_caliente: number } };
    };

    const acero = await acerosService.obtenerPorId(p.material_acero_id as number);
    if (!acero) throw new Error('Acero no encontrado');

    const [tarifas, factores] = await Promise.all([
      tarifasService.obtenerMapa(),
      factoresService.obtenerMapa(),
    ]);

    // Reconstrucción en modo 'experto' con las horas ya calculadas
    const entradaBase: EntradaMolde = {
      modo_horas: 'experto',
      horas_experto: desglose.desglose_molde.horas,
      bbox_x_mm:    p.bbox_x_mm as number,
      bbox_y_mm:    p.bbox_y_mm as number,
      bbox_z_mm:    p.bbox_z_mm as number,
      acabado_spi:  p.acabado_spi as AcabadoSPI,
      tolerancia:   p.tolerancia as Tolerancia,
      n_cavidades:  p.n_cavidades as number,
      canal_caliente: (desglose.desglose_molde.c_material.canal_caliente ?? 0) > 0,
      acero,
      tarifas,
      factores,
      margen_pct: p.margen_pct as number,
    };

    const cBase = desglose.desglose_molde.c_molde_total;

    const resultados: {
      tipo: 'factor' | 'tarifa'; clave: string;
      delta_mas_pct: number; delta_menos_pct: number;
    }[] = [];

    for (const clave of CLAVES_FACTOR) {
      const vBase = factores[clave];
      if (vBase == null) continue;
      const rMas   = calcularMolde({ ...entradaBase, factores: { ...factores, [clave]: vBase * 1.2 } });
      const rMenos = calcularMolde({ ...entradaBase, factores: { ...factores, [clave]: vBase * 0.8 } });
      resultados.push({
        tipo: 'factor', clave,
        delta_mas_pct:   +((rMas.c_molde_total   - cBase) / cBase * 100).toFixed(2),
        delta_menos_pct: +((rMenos.c_molde_total - cBase) / cBase * 100).toFixed(2),
      });
    }

    for (const clave of CLAVES_TARIFA) {
      const vBase = tarifas[clave];
      if (vBase == null) continue;
      const rMas   = calcularMolde({ ...entradaBase, tarifas: { ...tarifas, [clave]: vBase * 1.2 } });
      const rMenos = calcularMolde({ ...entradaBase, tarifas: { ...tarifas, [clave]: vBase * 0.8 } });
      resultados.push({
        tipo: 'tarifa', clave,
        delta_mas_pct:   +((rMas.c_molde_total   - cBase) / cBase * 100).toFixed(2),
        delta_menos_pct: +((rMenos.c_molde_total - cBase) / cBase * 100).toFixed(2),
      });
    }

    // Ordenar por impacto absoluto del +20%
    resultados.sort((a, b) => Math.abs(b.delta_mas_pct) - Math.abs(a.delta_mas_pct));

    res.json({ ok: true, datos: { c_molde_base: cBase, presupuesto_id, resultados } });
  } catch (err) {
    next(err);
  }
}

export async function exportarCSV(_req: Request, res: Response, next: NextFunction) {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT pr.id,
              py.nombre  AS proyecto,
              pz.nombre  AS pieza,
              mr.abreviatura AS resina,
              ma.designacion AS acero,
              pr.n_cavidades, pr.volumen_produccion, pr.margen_pct,
              pr.coste_molde_eur, pr.coste_pieza_eur,
              DATE_FORMAT(pr.fecha, '%Y-%m-%d %H:%i') AS fecha
       FROM presupuestos pr
       JOIN piezas pz           ON pz.id = pr.pieza_id
       JOIN proyectos py         ON py.id = pr.proyecto_id
       JOIN materiales_resina mr ON mr.id = pz.material_resina_id
       JOIN materiales_acero  ma ON ma.id = pr.material_acero_id
       ORDER BY pr.fecha DESC`
    );

    const cols = [
      'id', 'proyecto', 'pieza', 'resina', 'acero',
      'n_cavidades', 'volumen_produccion', 'margen_pct',
      'coste_molde_eur', 'coste_pieza_eur', 'fecha',
    ];

    const csv = [
      cols.join(';'),
      ...rows.map(row =>
        cols.map(c => {
          const v = String((row as Record<string, unknown>)[c] ?? '').replace(/"/g, '""');
          return v.includes(';') || v.includes('"') ? `"${v}"` : v;
        }).join(';')
      ),
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="presupuestos_moldcost.csv"');
    res.send('﻿' + csv); // BOM para compatibilidad con Excel
  } catch (err) {
    next(err);
  }
}
