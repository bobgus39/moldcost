import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// TiDB Cloud (y la mayoría de MySQL gestionados) exigen TLS. En local no.
const usarTLS = process.env.DB_SSL === 'true';

// En serverless cada instancia mantiene su propio pool, así que conviene un
// límite bajo para no agotar las conexiones del plan gratuito.
const maxConexiones = Number(process.env.DB_POOL_LIMIT) || (usarTLS ? 3 : 10);

// Pool de conexiones a MySQL
export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tfg_moldes',
  charset: 'utf8mb4',
  ...(usarTLS ? { ssl: { minVersion: 'TLSv1.2' } } : {}),
  waitForConnections: true,
  connectionLimit: maxConexiones,
  queueLimit: 0,
  // MySQL2 devuelve DECIMAL como string por defecto; esto los convierte a number
  typeCast(field, next) {
    if (field.type === 'DECIMAL' || field.type === 'NEWDECIMAL') {
      const val = field.string();
      return val === null ? null : Number(val);
    }
    return next();
  },
});

// Verifica la conexión al arrancar
export async function verificarConexion(): Promise<void> {
  const conn = await pool.getConnection();
  console.log('✅ Conexión a MySQL establecida');
  conn.release();
}
