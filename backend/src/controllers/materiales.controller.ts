import { Request, Response, NextFunction } from 'express';
import * as materialesService from '../services/materiales.service';

export async function listar(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await materialesService.obtenerTodos() });
  } catch (err) { next(err); }
}

export async function obtenerUno(req: Request, res: Response, next: NextFunction) {
  try {
    const m = await materialesService.obtenerPorId(Number(req.params.id));
    if (!m) { res.status(404).json({ ok: false, mensaje: 'Material no encontrado' }); return; }
    res.json({ ok: true, datos: m });
  } catch (err) { next(err); }
}

export async function crear(req: Request, res: Response, next: NextFunction) {
  try {
    const id = await materialesService.crear(req.body);
    res.status(201).json({ ok: true, datos: { id } });
  } catch (err) { next(err); }
}

export async function actualizar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await materialesService.actualizar(Number(req.params.id), req.body);
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Material no encontrado' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function eliminar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await materialesService.eliminar(Number(req.params.id));
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Material no encontrado' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}
