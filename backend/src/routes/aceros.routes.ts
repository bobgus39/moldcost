import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/aceros.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglas = [
  body('designacion').trim().notEmpty(),
  body('norma').trim().notEmpty(),
  body('precio_kg_eur').isFloat({ min: 0 }),
  body('densidad_g_cm3').isFloat({ min: 0.1 }),
  body('uso').trim().notEmpty(),
  body('fuente').trim().notEmpty(),
];

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtenerUno);
router.post('/', reglas, validar, ctrl.crear);
router.put('/:id', reglas, validar, ctrl.actualizar);
router.delete('/:id', ctrl.eliminar);

export default router;
