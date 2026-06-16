import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

// Ejecuta tras las reglas de express-validator y corta si hay errores
export function validar(req: Request, res: Response, next: NextFunction): void {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    res.status(400).json({
      ok: false,
      mensaje: 'Datos de entrada inválidos',
      errores: errores.array(),
    });
    return;
  }
  next();
}
