import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/tarifas.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglasActualizar = [
  body('tarifa_eur_hora').isFloat({ min: 0 }),
  body('fuente').trim().notEmpty(),
  body('motivo').trim().notEmpty(),
];

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtenerUno);
router.put('/:id', reglasActualizar, validar, ctrl.actualizar);
router.get('/:id/historial', ctrl.obtenerHistorial);

export default router;
