import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { verificarConexion } from './config/db';

const PORT = process.env.PORT || 3001;

async function arrancar() {
  await verificarConexion();
  app.listen(PORT, () => {
    console.log(`🚀 Backend escuchando en http://localhost:${PORT}`);
  });
}

arrancar().catch((err) => {
  console.error('❌ Error al arrancar el servidor:', err);
  process.exit(1);
});
