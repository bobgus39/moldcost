import { Request, Response, NextFunction } from 'express';
import * as presupuestosService from '../services/presupuestos.service';

export async function listar(_req: Request, res: Response, next: NextFunction) {
  try {
    const presupuestos = await presupuestosService.obtenerTodos();
    res.json({ ok: true, datos: presupuestos });
  } catch (err) {
    next(err);
  }
}

export async function obtenerUno(req: Request, res: Response, next: NextFunction) {
  try {
    const presupuesto = await presupuestosService.obtenerPorId(Number(req.params.id));
    if (!presupuesto) {
      res.status(404).json({ ok: false, mensaje: 'Presupuesto no encontrado' });
      return;
    }
    res.json({ ok: true, datos: presupuesto });
  } catch (err) {
    next(err);
  }
}

export async function crear(req: Request, res: Response, next: NextFunction) {
  try {
    const resultado = await presupuestosService.calcularYGuardar(req.body);
    res.status(201).json({ ok: true, datos: resultado });
  } catch (err) {
    next(err);
  }
}

export async function guardar(req: Request, res: Response, next: NextFunction) {
  try {
    const id = await presupuestosService.guardarDesdeCalculo(req.body);
    res.status(201).json({ ok: true, datos: { id } });
  } catch (err) {
    next(err);
  }
}

export async function eliminar(req: Request, res: Response, next: NextFunction) {
  try {
    const eliminado = await presupuestosService.eliminar(Number(req.params.id));
    if (!eliminado) {
      res.status(404).json({ ok: false, mensaje: 'Presupuesto no encontrado' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
