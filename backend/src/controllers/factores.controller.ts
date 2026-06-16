import { Request, Response, NextFunction } from 'express';
import * as factoresService from '../services/factores.service';

export async function listar(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await factoresService.obtenerTodos() });
  } catch (err) { next(err); }
}

export async function obtenerUno(req: Request, res: Response, next: NextFunction) {
  try {
    const f = await factoresService.obtenerPorId(Number(req.params.id));
    if (!f) { res.status(404).json({ ok: false, mensaje: 'Factor no encontrado' }); return; }
    res.json({ ok: true, datos: f });
  } catch (err) { next(err); }
}

export async function actualizar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await factoresService.actualizar(Number(req.params.id), req.body);
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Factor no encontrado' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function obtenerHistorial(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await factoresService.obtenerHistorial(Number(req.params.id)) });
  } catch (err) { next(err); }
}
