# Despliegue — Vercel + TiDB Cloud Serverless

Arquitectura desplegada:

```
  navegador
     │
     ▼
  ┌──────────────────── Vercel (un solo proyecto) ─────────────────────┐
  │  dist/          →  estáticos (React + Vite)                        │
  │  api/index.ts   →  función serverless que envuelve el Express      │
  └────────────────────────────────────────────────────────────────────┘
     │
     ▼
  TiDB Cloud Serverless (protocolo MySQL, TLS)
```

El `rewrite` de `vercel.json` manda `/api/*` a la función, así que **frontend y
API comparten dominio**: no hay CORS que configurar y los enlaces directos como
`/api/admin/exportar-csv` siguen funcionando.

---

## 1. Crear la base de datos en TiDB Cloud

1. Entra en <https://tidbcloud.com> y crea un *cluster* **Serverless** (plan
   gratuito). Elige la región más cercana.
2. En **Connect**, escoge el lenguaje/driver **Node.js** y copia los datos de
   conexión: host, puerto (`4000`), usuario y contraseña.
   > El usuario de TiDB tiene forma `xxxxxxxx.root`. Cópialo entero.

   > ⚠️ La cadena que muestra la consola termina en `/sys` (o `/test`): es la
   > base de datos **de sistema**, no la de la aplicación. Ignora esa parte —
   > el `DB_NAME` correcto es `tfg_moldes`, el que crea `schema.sql`.

3. Carga el esquema y los datos. Desde tu máquina, con el cliente de MySQL:

   ```bash
   mysql --host <HOST> --port 4000 --user <USUARIO> -p \
         --ssl-mode=VERIFY_IDENTITY --ssl-ca=<RUTA_CA> < backend/src/db/schema.sql

   mysql --host <HOST> --port 4000 --user <USUARIO> -p \
         --ssl-mode=VERIFY_IDENTITY --ssl-ca=<RUTA_CA> < backend/src/db/seed.sql
   ```

   `schema.sql` ya hace `CREATE DATABASE tfg_moldes` y `USE tfg_moldes`, cosa
   que TiDB permite, así que no hay que retocarlo.

   > En **Windows** el cliente `mysql` no trae un certificado raíz por defecto y
   > `VERIFY_IDENTITY` falla sin `--ssl-ca`. La consola de TiDB indica la ruta
   > según el sistema. Alternativa sin fricción: pegar el contenido de los dos
   > `.sql` en el **SQL Editor** de la propia consola de TiDB Cloud.

   > Si usaras otro proveedor (Aiven, Alwaysdata...) que **no** deja crear bases
   > de datos, borra esas dos primeras sentencias y usa la BD que te asignen.

## 2. Desplegar en Vercel

1. Sube el repositorio a GitHub.
2. En Vercel: **Add New → Project** e importa el repo.
3. **Root Directory: déjalo en la raíz del repositorio** (vacío), no lo apuntes
   a `frontend/`. La carpeta `api/` vive en la raíz y si acotas el Root
   Directory, Vercel no la encontrará y no habrá backend.

   El resto lo fija `vercel.json`: comando de build
   (`npm run build --workspace=frontend`), directorio de salida (`dist`) y los
   rewrites. En **Settings → Build & Deployment**, deja los campos *Build
   Command* y *Output Directory* **sin override**; si el dashboard los sobrescribe
   puede ignorar lo que diga `vercel.json`.
4. Añade las variables de entorno (**Settings → Environment Variables**), en los
   tres entornos (Production, Preview, Development):

   | Variable      | Valor                                  |
   |---------------|----------------------------------------|
   | `DB_HOST`     | el host de TiDB                        |
   | `DB_PORT`     | `4000`                                 |
   | `DB_USER`     | tu usuario `xxxxxxxx.root`             |
   | `DB_PASSWORD` | la contraseña de TiDB                  |
   | `DB_NAME`     | `tfg_moldes`                           |
   | `DB_SSL`      | `true`                                 |

   `DB_SSL=true` es **obligatorio**: TiDB rechaza conexiones sin TLS.

   `DB_NAME` es `tfg_moldes`, **no** el `sys`/`test` que aparece al final de la
   cadena de conexión de la consola.

   No hace falta `CORS_ORIGIN` (mismo dominio) ni `PORT` (lo gestiona Vercel).

   > La contraseña vive solo aquí y en tu `backend/.env` local (ignorado por
   > git). Nunca en un archivo versionado: el repo va a GitHub para que Vercel
   > lo despliegue.

5. **Deploy**. Comprueba que responde:
   `https://<tu-proyecto>.vercel.app/api/health` → `{"ok":true,...}`

---

## Desarrollo en local

No cambia nada respecto a antes:

```bash
npm install
npm run dev        # backend en :3001 + frontend en :5173
```

Copia `backend/.env.example` a `backend/.env` y rellena tu MySQL local con
`DB_SSL=false`. El proxy de Vite sigue redirigiendo `/api` a `localhost:3001`,
igual que el rewrite hace en producción.

---

## Notas y limitaciones

- **Pool de conexiones.** En serverless cada instancia abre su propio pool. Con
  `DB_SSL=true` el límite por defecto baja a 3 conexiones (`DB_POOL_LIMIT` lo
  ajusta) para no agotar la cuota del plan gratuito.
- **Arranque en frío.** La primera petición tras un rato de inactividad tarda
  ~1 s. Es mucho mejor que el free tier de Render (~50 s), pero no es cero: si
  vas a defender el TFG en directo, entra en la web un minuto antes.
- **Plan Hobby de Vercel.** Prohíbe el uso comercial; un TFG entra sin problema.
  Las funciones tienen un límite de duración por invocación (10 s por defecto),
  holgado para estos cálculos.
- **Los tiers gratuitos cambian.** Verifica las condiciones vigentes de Vercel y
  TiDB antes de depender de ellas para la entrega.
