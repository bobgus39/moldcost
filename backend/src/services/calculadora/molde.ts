/**
 * Módulo puro: cálculo del coste del molde.
 *
 * Fórmula exacta:
 *   C_molde = C_diseño + C_material + C_mecanizado + C_acabado + C_montaje + C_pruebas
 *   C_molde_total = C_molde × (1 + overhead) × (1 + margen)
 *
 * Recargo de tolerancia (tabla 2.D):
 *   Se aplica SOLO sobre C_mecanizado + C_acabado.
 *   - normal    → 0 %
 *   - fina      → +25 %  (±0,025 mm)
 *   - muy_fina  → +45 %  (±0,001 mm)
 */

import { EntradaMolde, DesgloseMolde, HorasProceso, Tolerancia, AcabadoSPI, ErrorCalculo } from './types';
import { estimarHorasParametrico, resolverHorasExperto } from './horas';

// ── Helpers ───────────────────────────────────────────────────

function r(n: number, d = 2) { return Math.round(n * 10 ** d) / 10 ** d; }

function recargoToleranciaPct(tolerancia: Tolerancia, f: Record<string, number>): number {
  const factor = f[`factor_tolerancia_${tolerancia}`] ?? 1.0;
  return factor - 1.0;  // 0.0 / 0.25 / 0.45
}

// Recargo SPI sobre el coste bruto del molde (aplica texturizado D)
function recargoAcabadoMolde(acabado: AcabadoSPI, f: Record<string, number>): number {
  const grupo = acabado[0];
  return f[`recargo_acabado_${grupo}`] ?? 0;
}

// ── Validación de entrada ─────────────────────────────────────

function validar(e: EntradaMolde): void {
  if (e.n_cavidades < 1) throw new ErrorCalculo('n_cavidades debe ser ≥ 1');
  if (e.margen_pct < 0)  throw new ErrorCalculo('margen_pct no puede ser negativo');
  if (e.bbox_x_mm <= 0 || e.bbox_y_mm <= 0 || e.bbox_z_mm <= 0) {
    throw new ErrorCalculo('Las dimensiones del bounding box deben ser > 0');
  }
  if (e.modo_horas === 'parametrico') {
    const c = e.complejidad ?? 5;
    if (c < 1 || c > 10) throw new ErrorCalculo(`complejidad debe ser 1-10, recibido: ${c}`);
  }
}

// ── Cálculo del coste del molde ───────────────────────────────

export function calcularMolde(e: EntradaMolde): DesgloseMolde {
  validar(e);

  const { tarifas: t, factores: f, acero } = e;
  const complejidad = e.complejidad ?? 5;
  const n_correderas = e.n_correderas ?? 0;

  // ── 1. Horas ────────────────────────────────────────────────
  let horas: HorasProceso;
  if (e.modo_horas === 'parametrico') {
    horas = estimarHorasParametrico(
      e.bbox_x_mm, e.bbox_y_mm, e.bbox_z_mm,
      complejidad, e.n_cavidades, n_correderas,
      e.acabado_spi, e.tolerancia, f
    );
  } else {
    horas = resolverHorasExperto(e.horas_experto ?? {});
  }

  // ── 2. C_diseño ─────────────────────────────────────────────
  const c_diseno = r(horas.diseno * (t['diseno_cad_cam'] ?? 55));

  // ── 3. C_material ───────────────────────────────────────────
  const margen_mm = f['margen_portamolde_mm'] ?? 60;
  const f_altura  = f['factor_altura_portamolde'] ?? 3.0;

  // Portamolde: bloque de acero estructural (P20 genérico, precio placa)
  const V_portamolde_mm3 =
    (e.bbox_x_mm + 2 * margen_mm)
    * (e.bbox_y_mm + 2 * margen_mm)
    * (e.bbox_z_mm * f_altura);
  const V_portamolde_dm3 = V_portamolde_mm3 / 1e6;
  const peso_portamolde_kg = V_portamolde_dm3 * 7.85;  // densidad acero estructural
  const portamolde = r(peso_portamolde_kg * (f['precio_kg_portamolde_eur'] ?? 3.50));

  // Acero de cavidad (acero herramienta seleccionado)
  const V_cavidad_cm3 =
    (e.bbox_x_mm / 10) * (e.bbox_y_mm / 10) * (e.bbox_z_mm / 10)
    * (f['factor_bloque_cavidad'] ?? 0.25)
    * e.n_cavidades;
  const peso_cavidad_kg = V_cavidad_cm3 * acero.densidad_g_cm3 / 1000;
  const acero_cavidad = r(peso_cavidad_kg * acero.precio_kg_eur);

  // Componentes normalizados (expulsores, guías, muelles, bridas)
  const componentes_normalizados = r(
    (portamolde + acero_cavidad) * (f['factor_componentes_normalizados'] ?? 0.15)
  );

  // Canal caliente (opcional)
  const canal_caliente_eur = e.canal_caliente
    ? r(e.n_cavidades * (f['precio_drop_canal_caliente_eur'] ?? 650))
    : 0;

  const c_material_total = portamolde + acero_cavidad + componentes_normalizados + canal_caliente_eur;

  // ── 4. C_mecanizado ─────────────────────────────────────────
  // Σ(H_proceso × tarifa_proceso) para los 6 procesos de maquinado
  const fresado_eur     = r(horas.fresado     * (t['fresado_cnc_3ejes'] ?? 50));
  const torneado_eur    = r(horas.torneado    * (t['torneado_cnc']      ?? 45));
  const taladrado_eur   = r(horas.taladrado_refrigeracion * (t['taladrado_profundo'] ?? 50));
  const edm_pen_eur     = r(horas.edm_penetracion * (t['edm_penetracion'] ?? 57.5));
  const edm_hilo_eur    = r(horas.edm_hilo    * (t['edm_hilo']          ?? 55));
  const rectificado_eur = r(horas.rectificado * (t['rectificado']        ?? 50));

  const c_mecanizado_subtotal = fresado_eur + torneado_eur + taladrado_eur
    + edm_pen_eur + edm_hilo_eur + rectificado_eur;

  // Recargo por tolerancia sobre C_mecanizado
  const recargo_tol_pct = recargoToleranciaPct(e.tolerancia, f);
  const recargo_tol_mecanizado = r(c_mecanizado_subtotal * recargo_tol_pct);
  const c_mecanizado_total = c_mecanizado_subtotal + recargo_tol_mecanizado;

  // ── 5. C_acabado ────────────────────────────────────────────
  // Recargo de acabado SPI (texturizado D se imputa aquí)
  const c_pulido_base = r(horas.pulido * (t['pulido_manual'] ?? 37.5));
  const recargo_spi   = r((c_material_total + c_mecanizado_total) * recargoAcabadoMolde(e.acabado_spi, f));
  const c_acabado_base = c_pulido_base + recargo_spi;

  // Recargo por tolerancia también sobre C_acabado
  const recargo_tol_acabado = r(c_acabado_base * recargo_tol_pct);
  const c_acabado_total = c_acabado_base + recargo_tol_acabado;

  // ── 6. C_montaje ────────────────────────────────────────────
  const c_montaje = r(horas.montaje * (t['montaje_ajuste'] ?? 42.5));

  // ── 7. C_pruebas ────────────────────────────────────────────
  const c_pruebas = r(horas.pruebas * (t['prueba_inyeccion'] ?? 90));

  // ── Totales ─────────────────────────────────────────────────
  const c_molde_subtotal = r(
    c_diseno + c_material_total + c_mecanizado_total
    + c_acabado_total + c_montaje + c_pruebas
  );

  const overhead_frac = f['overhead_produccion'] ?? 0.20;
  const margen_frac   = e.margen_pct / 100;

  const overhead_eur = r(c_molde_subtotal * overhead_frac);
  const tras_overhead = c_molde_subtotal * (1 + overhead_frac);
  const margen_eur   = r(tras_overhead * margen_frac);
  const c_molde_total = r(tras_overhead * (1 + margen_frac));

  return {
    horas,
    c_diseno,
    c_material: {
      portamolde,
      acero_cavidad,
      componentes_normalizados,
      canal_caliente: canal_caliente_eur,
      total: r(c_material_total),
    },
    c_mecanizado: {
      fresado: fresado_eur,
      torneado: torneado_eur,
      taladrado_refrigeracion: taladrado_eur,
      edm_penetracion: edm_pen_eur,
      edm_hilo: edm_hilo_eur,
      rectificado: rectificado_eur,
      subtotal: r(c_mecanizado_subtotal),
      recargo_tolerancia: recargo_tol_mecanizado,
      total: r(c_mecanizado_total),
    },
    c_acabado: {
      pulido: c_pulido_base,
      recargo_tolerancia: recargo_tol_acabado,
      total: r(c_acabado_total),
    },
    c_montaje,
    c_pruebas,
    c_molde_subtotal,
    overhead_eur,
    margen_eur,
    c_molde_total,
  };
}
