import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/presupuestos.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglasCrear = [
  body('pieza_id').isInt({ min: 1 }),
  body('material_acero_id').isInt({ min: 1 }),
  body('n_cavidades').isInt({ min: 1 }),
  body('volumen_produccion').isInt({ min: 1 }),
  body('margen_pct').isFloat({ min: 0, max: 200 }),
];

const reglasGuardar = [
  body('nombre_pieza').isString().trim().notEmpty(),
  body('masa_g').isFloat({ min: 0.001 }),
  body('espesor_max_mm').isFloat({ min: 0.1 }),
  body('bbox_x_mm').isFloat({ min: 0.1 }),
  body('bbox_y_mm').isFloat({ min: 0.1 }),
  body('bbox_z_mm').isFloat({ min: 0.1 }),
  body('material_resina_id').isInt({ min: 1 }),
  body('material_acero_id').isInt({ min: 1 }),
  body('n_cavidades').isInt({ min: 1 }),
  body('volumen_produccion').isInt({ min: 1 }),
  body('margen_pct').isFloat({ min: 0, max: 200 }),
  body('coste_molde_eur').isFloat({ min: 0 }),
  body('coste_pieza_eur').isFloat({ min: 0 }),
];

router.get('/',          ctrl.listar);
router.get('/:id',       ctrl.obtenerUno);
router.post('/',         reglasCrear,   validar, ctrl.crear);
router.post('/guardar',  reglasGuardar, validar, ctrl.guardar);
router.delete('/:id',    ctrl.eliminar);

export default router;
