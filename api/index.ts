/**
 * Punto de entrada de la API en Vercel.
 *
 * Vercel trata cada archivo de /api como una función serverless. El rewrite
 * definido en vercel.json manda todo `/api/*` aquí conservando la ruta
 * original, de modo que los routers de Express (montados en `/api/...`)
 * siguen encajando sin cambios.
 *
 * Una app de Express es un manejador `(req, res)`, así que sirve directamente
 * como función. No se llama a `app.listen()`: de eso se encarga Vercel.
 */
import app from '../backend/src/app';

export default app;
