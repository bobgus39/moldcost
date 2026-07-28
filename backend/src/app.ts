import express from 'express';
import cors from 'cors';
import materialesRouter    from './routes/materiales.routes';
import acerosRouter        from './routes/aceros.routes';
import tarifasRouter       from './routes/tarifas.routes';
import factoresRouter      from './routes/factores.routes';
import proyectosRouter     from './routes/proyectos.routes';
import piezasRouter        from './routes/piezas.routes';
import presupuestosRouter  from './routes/presupuestos.routes';
import calculoRouter       from './routes/calculo.routes';
import adminRouter         from './routes/admin.routes';
import { manejadorErrores } from './middlewares/errores.middleware';

const app = express();

// En producción el frontend y la API comparten origen (rewrite de Vercel), así
// que no hace falta CORS. Se mantiene configurable para poder servir la API
// desde otro dominio sin tocar el código.
const origenesPermitidos = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: origenesPermitidos.includes('*') ? true : origenesPermitidos }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mensaje: 'Servidor operativo' });
});

app.use('/api/materiales',   materialesRouter);
app.use('/api/aceros',       acerosRouter);
app.use('/api/tarifas',      tarifasRouter);
app.use('/api/factores',     factoresRouter);
app.use('/api/proyectos',    proyectosRouter);
app.use('/api/piezas',       piezasRouter);
app.use('/api/presupuestos', presupuestosRouter);
app.use('/api',             calculoRouter);
app.use('/api/admin',       adminRouter);

app.use(manejadorErrores);

export default app;
