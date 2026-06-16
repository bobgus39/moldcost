import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/piezas.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglas = [
  body('proyecto_id').isInt({ min: 1 }),
  body('nombre').trim().notEmpty(),
  body('masa_g').isFloat({ min: 0.001 }),
  body('espesor_max_mm').isFloat({ min: 0.1 }),
  body('volumen_cm3').isFloat({ min: 0.001 }),
  body('bbox_x_mm').isFloat({ min: 0.1 }),
  body('bbox_y_mm').isFloat({ min: 0.1 }),
  body('bbox_z_mm').isFloat({ min: 0.1 }),
  body('material_resina_id').isInt({ min: 1 }),
  body('acabado_spi').isIn(['A1','A2','A3','B1','B2','B3','C1','C2','C3','D1','D2','D3']),
  body('tolerancia').isIn(['normal','fina','muy_fina']),
];

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtenerUna);
router.post('/', reglas, validar, ctrl.crear);
router.put('/:id', reglas, validar, ctrl.actualizar);
router.delete('/:id', ctrl.eliminar);

export default router;
