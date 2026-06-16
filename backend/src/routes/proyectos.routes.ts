import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/proyectos.controller';
import { validar } from '../middlewares/validacion.middleware';

const router = Router();

const reglas = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
];

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtenerUno);
router.post('/', reglas, validar, ctrl.crear);
router.put('/:id', reglas, validar, ctrl.actualizar);
router.delete('/:id', ctrl.eliminar);

export default router;
