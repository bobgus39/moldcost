import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/factores.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglasActualizar = [
  body('valor').isFloat(),
  body('fuente').trim().notEmpty(),
  body('motivo').trim().notEmpty(),
];

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtenerUno);
router.put('/:id', reglasActualizar, validar, ctrl.actualizar);
router.get('/:id/historial', ctrl.obtenerHistorial);

export default router;
