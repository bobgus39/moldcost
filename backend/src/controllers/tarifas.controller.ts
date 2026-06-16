import { Request, Response, NextFunction } from 'express';
import * as tarifasService from '../services/tarifas.service';

export async function listar(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await tarifasService.obtenerTodas() });
  } catch (err) { next(err); }
}

export async function obtenerUno(req: Request, res: Response, next: NextFunction) {
  try {
    const t = await tarifasService.obtenerPorId(Number(req.params.id));
    if (!t) { res.status(404).json({ ok: false, mensaje: 'Tarifa no encontrada' }); return; }
    res.json({ ok: true, datos: t });
  } catch (err) { next(err); }
}

export async function actualizar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await tarifasService.actualizar(Number(req.params.id), req.body);
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Tarifa no encontrada' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function obtenerHistorial(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await tarifasService.obtenerHistorial(Number(req.params.id)) });
  } catch (err) { next(err); }
}
