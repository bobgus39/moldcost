import { Request, Response, NextFunction } from 'express';
import * as piezasService from '../services/piezas.service';

export async function listar(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await piezasService.obtenerTodas() });
  } catch (err) { next(err); }
}

export async function obtenerUna(req: Request, res: Response, next: NextFunction) {
  try {
    const pieza = await piezasService.obtenerPorId(Number(req.params.id));
    if (!pieza) { res.status(404).json({ ok: false, mensaje: 'Pieza no encontrada' }); return; }
    res.json({ ok: true, datos: pieza });
  } catch (err) { next(err); }
}

export async function crear(req: Request, res: Response, next: NextFunction) {
  try {
    const id = await piezasService.crear(req.body);
    res.status(201).json({ ok: true, datos: { id } });
  } catch (err) { next(err); }
}

export async function actualizar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await piezasService.actualizar(Number(req.params.id), req.body);
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Pieza no encontrada' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function eliminar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await piezasService.eliminar(Number(req.params.id));
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Pieza no encontrada' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}
