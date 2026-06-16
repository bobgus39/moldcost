import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
}

// Manejador global de errores
export function manejadorErrores(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err.statusCode || 500;
  const mensaje = err.message || 'Error interno del servidor';

  console.error(`[ERROR ${statusCode}]`, mensaje);

  res.status(statusCode).json({
    ok: false,
    mensaje,
  });
}
