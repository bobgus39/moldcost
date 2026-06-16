import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/admin.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

router.post('/sensibilidad',
  [body('presupuesto_id').isInt({ min: 1 })],
  validar,
  ctrl.sensibilidad
);

router.get('/exportar-csv', ctrl.exportarCSV);

export default router;
