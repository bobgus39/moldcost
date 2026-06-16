import { Request, Response, NextFunction } from 'express';
import { calcularMolde, calcularPieza, calcularPresupuestoCompleto } from '../services/calculadora';
import * as materialesService from '../services/materiales.service';
import * as acerosService from '../services/aceros.service';
import * as tarifasService from '../services/tarifas.service';
import * as factoresService from '../services/factores.service';
import type { EntradaMolde, EntradaPieza } from '../services/calculadora';

async function cargarReferencias() {
  const [tarifas, factores] = await Promise.all([
    tarifasService.obtenerMapa(),
    factoresService.obtenerMapa(),
  ]);
  return { tarifas, factores };
}

// POST /api/calcular-molde
export async function calcularMoldeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { material_acero_id, ...body } = req.body as Record<string, unknown> & { material_acero_id: number };

    const acero = await acerosService.obtenerPorId(Number(material_acero_id));
    if (!acero) { res.status(404).json({ ok: false, mensaje: 'Acero no encontrado' }); return; }

    const { tarifas, factores } = await cargarReferencias();

    const entrada: EntradaMolde = {
      modo_horas:   body.modo_horas as 'parametrico' | 'experto' ?? 'parametrico',
      bbox_x_mm:    Number(body.bbox_x_mm),
      bbox_y_mm:    Number(body.bbox_y_mm),
      bbox_z_mm:    Number(body.bbox_z_mm),
      complejidad:  body.complejidad != null ? Number(body.complejidad) : 5,
      n_correderas: body.n_correderas != null ? Number(body.n_correderas) : 0,
      horas_experto: body.horas_experto as EntradaMolde['horas_experto'],
      acabado_spi:  body.acabado_spi as EntradaMolde['acabado_spi'] ?? 'B2',
      tolerancia:   body.tolerancia  as EntradaMolde['tolerancia']  ?? 'normal',
      n_cavidades:  Number(body.n_cavidades ?? 1),
      canal_caliente: Boolean(body.canal_caliente),
      acero,
      tarifas,
      factores,
      margen_pct: Number(body.margen_pct ?? 15),
    };

    const desglose = calcularMolde(entrada);
    res.json({ ok: true, datos: desglose });
  } catch (err) { next(err); }
}

// POST /api/calcular-pieza
export async function calcularPiezaHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body as Record<string, unknown> & { material_resina_id: number };

    const resina = await materialesService.obtenerPorId(Number(body.material_resina_id));
    if (!resina) { res.status(404).json({ ok: false, mensaje: 'Resina no encontrada' }); return; }

    const entrada: EntradaPieza = {
      masa_pieza_g:           Number(body.masa_pieza_g),
      masa_colada_g:          Number(body.masa_colada_g ?? 0),
      espesor_max_mm:         Number(body.espesor_max_mm),
      resina,
      n_cavidades:            Number(body.n_cavidades ?? 1),
      t_inyeccion_s:          Number(body.t_inyeccion_s ?? 3),
      t_apertura_s:           Number(body.t_apertura_s ?? 6),
      tarifa_maquina_eur_h:   Number(body.tarifa_maquina_eur_h ?? 90),
      tarifa_mano_obra_eur_h: Number(body.tarifa_mano_obra_eur_h ?? 18),
      operarios_por_maquina:  Number(body.operarios_por_maquina ?? 0.5),
      c_molde_total:          Number(body.c_molde_total),
      N_total_piezas:         Number(body.N_total_piezas),
      merma_decimal:          Number(body.merma_decimal ?? 0.05),
    };

    const desglose = calcularPieza(entrada);
    res.json({ ok: true, datos: desglose });
  } catch (err) { next(err); }
}

// POST /api/presupuesto-completo
export async function presupuestoCompletoHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body as Record<string, unknown> & {
      material_acero_id: number;
      material_resina_id: number;
    };

    const [acero, resina] = await Promise.all([
      acerosService.obtenerPorId(Number(body.material_acero_id)),
      materialesService.obtenerPorId(Number(body.material_resina_id)),
    ]);
    if (!acero)  { res.status(404).json({ ok: false, mensaje: 'Acero no encontrado' }); return; }
    if (!resina) { res.status(404).json({ ok: false, mensaje: 'Resina no encontrada' }); return; }

    const { tarifas, factores } = await cargarReferencias();

    const entradaMolde: EntradaMolde = {
      modo_horas:    body.modo_horas as 'parametrico' | 'experto' ?? 'parametrico',
      bbox_x_mm:     Number(body.bbox_x_mm),
      bbox_y_mm:     Number(body.bbox_y_mm),
      bbox_z_mm:     Number(body.bbox_z_mm),
      complejidad:   body.complejidad != null ? Number(body.complejidad) : 5,
      n_correderas:  body.n_correderas != null ? Number(body.n_correderas) : 0,
      horas_experto: body.horas_experto as EntradaMolde['horas_experto'],
      acabado_spi:   body.acabado_spi  as EntradaMolde['acabado_spi'] ?? 'B2',
      tolerancia:    body.tolerancia   as EntradaMolde['tolerancia']  ?? 'normal',
      n_cavidades:   Number(body.n_cavidades ?? 1),
      canal_caliente: Boolean(body.canal_caliente),
      acero,
      tarifas,
      factores,
      margen_pct: Number(body.margen_pct ?? 15),
    };

    const entradaPieza = {
      masa_pieza_g:           Number(body.masa_pieza_g),
      masa_colada_g:          Number(body.masa_colada_g ?? 0),
      espesor_max_mm:         Number(body.espesor_max_mm),
      resina,
      n_cavidades:            Number(body.n_cavidades ?? 1),
      t_inyeccion_s:          Number(body.t_inyeccion_s ?? 3),
      t_apertura_s:           Number(body.t_apertura_s ?? 6),
      tarifa_maquina_eur_h:   Number(body.tarifa_maquina_eur_h ?? 90),
      tarifa_mano_obra_eur_h: Number(body.tarifa_mano_obra_eur_h ?? 18),
      operarios_por_maquina:  Number(body.operarios_por_maquina ?? 0.5),
      N_total_piezas:         Number(body.N_total_piezas),
      merma_decimal:          Number(body.merma_decimal ?? 0.05),
    };

    const resultado = calcularPresupuestoCompleto(entradaMolde, entradaPieza);
    res.json({ ok: true, datos: resultado });
  } catch (err) { next(err); }
}
