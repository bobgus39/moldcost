import { Request, Response, NextFunction } from 'express';
import * as acerosService from '../services/aceros.service';

export async function listar(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await acerosService.obtenerTodos() });
  } catch (err) { next(err); }
}

export async function obtenerUno(req: Request, res: Response, next: NextFunction) {
  try {
    const acero = await acerosService.obtenerPorId(Number(req.params.id));
    if (!acero) { res.status(404).json({ ok: false, mensaje: 'Acero no encontrado' }); return; }
    res.json({ ok: true, datos: acero });
  } catch (err) { next(err); }
}

export async function crear(req: Request, res: Response, next: NextFunction) {
  try {
    const id = await acerosService.crear(req.body);
    res.status(201).json({ ok: true, datos: { id } });
  } catch (err) { next(err); }
}

export async function actualizar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await acerosService.actualizar(Number(req.params.id), req.body);
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Acero no encontrado' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function eliminar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await acerosService.eliminar(Number(req.params.id));
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Acero no encontrado' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}
