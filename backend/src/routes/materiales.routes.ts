import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/materiales.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglas = [
  body('nombre').trim().notEmpty(),
  body('abreviatura').trim().notEmpty(),
  body('densidad_g_cm3').isFloat({ min: 0.1 }),
  body('difusividad_termica_m2s').isFloat({ min: 0 }),
  body('temp_masa_c').isFloat({ min: 0 }),
  body('temp_molde_c').isFloat({ min: 0 }),
  body('temp_expulsion_c').isFloat({ min: 0 }),
  body('precio_kg_eur').isFloat({ min: 0 }),
  body('fuente').trim().notEmpty(),
];

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtenerUno);
router.post('/', reglas, validar, ctrl.crear);
router.put('/:id', reglas, validar, ctrl.actualizar);
router.delete('/:id', ctrl.eliminar);

export default router;
