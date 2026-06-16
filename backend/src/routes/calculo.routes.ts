import { Router } from 'express';
import { body } from 'express-validator';
import { calcularMoldeHandler, calcularPiezaHandler, presupuestoCompletoHandler } from '../controllers/calculo.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglasGeometria = [
  body('bbox_x_mm').isFloat({ min: 0.1 }),
  body('bbox_y_mm').isFloat({ min: 0.1 }),
  body('bbox_z_mm').isFloat({ min: 0.1 }),
];

const reglasMolde = [
  ...reglasGeometria,
  body('material_acero_id').isInt({ min: 1 }),
  body('n_cavidades').optional().isInt({ min: 1 }),
  body('complejidad').optional().isFloat({ min: 1, max: 10 }),
  body('margen_pct').optional().isFloat({ min: 0, max: 200 }),
  body('modo_horas').optional().isIn(['parametrico', 'experto']),
];

// Para /calcular-pieza el c_molde_total es obligatorio (se suministra externamente).
const reglasPieza = [
  body('masa_pieza_g').isFloat({ min: 0.001 }),
  body('espesor_max_mm').isFloat({ min: 0.1 }),
  body('material_resina_id').isInt({ min: 1 }),
  body('c_molde_total').isFloat({ min: 0 }),
  body('N_total_piezas').isInt({ min: 1 }),
];

// Para /presupuesto-completo el c_molde_total NO se requiere
// porque se calcula internamente a partir del molde.
const reglasPiezaCompleta = [
  body('masa_pieza_g').isFloat({ min: 0.001 }),
  body('espesor_max_mm').isFloat({ min: 0.1 }),
  body('material_resina_id').isInt({ min: 1 }),
  body('N_total_piezas').isInt({ min: 1 }),
];

router.post('/calcular-molde',       reglasMolde,                              validar, calcularMoldeHandler);
router.post('/calcular-pieza',       reglasPieza,                              validar, calcularPiezaHandler);
router.post('/presupuesto-completo', [...reglasMolde, ...reglasPiezaCompleta], validar, presupuestoCompletoHandler);

export default router;
