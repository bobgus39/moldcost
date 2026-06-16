import { Request, Response, NextFunction } from 'express';
import * as proyectosService from '../services/proyectos.service';
import * as piezasService from '../services/piezas.service';

export async function listar(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ ok: true, datos: await proyectosService.obtenerTodos() });
  } catch (err) { next(err); }
}

export async function obtenerUno(req: Request, res: Response, next: NextFunction) {
  try {
    const proyecto = await proyectosService.obtenerPorId(Number(req.params.id));
    if (!proyecto) { res.status(404).json({ ok: false, mensaje: 'Proyecto no encontrado' }); return; }
    const piezas = await piezasService.obtenerPorProyecto(proyecto.id);
    res.json({ ok: true, datos: { ...proyecto, piezas } });
  } catch (err) { next(err); }
}

export async function crear(req: Request, res: Response, next: NextFunction) {
  try {
    const id = await proyectosService.crear(req.body);
    res.status(201).json({ ok: true, datos: { id } });
  } catch (err) { next(err); }
}

export async function actualizar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await proyectosService.actualizar(Number(req.params.id), req.body);
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Proyecto no encontrado' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function eliminar(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await proyectosService.eliminar(Number(req.params.id));
    if (!ok) { res.status(404).json({ ok: false, mensaje: 'Proyecto no encontrado' }); return; }
    res.json({ ok: true });
  } catch (err) { next(err); }
}
