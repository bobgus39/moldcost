/**
 * Estimación de horas por proceso para el molde de inyección.
 *
 * Modo PARAMÉTRICO — método tipo Boothroyd-Dewhurst (a calibrar).
 * ---------------------------------------------------------------
 * Las fórmulas siguen una ley potencial sobre el volumen envolvente
 * de la pieza, modificada por índice de complejidad y número de
 * cavidades, siguiendo el enfoque descrito en:
 *   Boothroyd G., Dewhurst P., Knight W. "Product Design for
 *   Manufacture and Assembly" 3ª ed. (2010), cap. Tooling Cost.
 *
 * TODOS los coeficientes k_* provienen de factores_recargo (BBDD)
 * y son editables desde la interfaz. Los valores por defecto del
 * seed son orientativos — deben calibrarse con datos reales.
 *
 * Modo EXPERTO — el usuario aporta las horas directamente.
 * Se valida que todos los campos sean ≥ 0.
 */

import { HorasProceso, AcabadoSPI, Tolerancia, ErrorCalculo } from './types';

// ── Modo paramétrico ─────────────────────────────────────────

/**
 * @param bbox_x_mm  Bounding box X en mm
 * @param bbox_y_mm  Bounding box Y en mm
 * @param bbox_z_mm  Bounding box Z en mm (altura de la cavidad)
 * @param complejidad  Índice 1-10 (5 = complejidad media)
 * @param n_cavidades  Número de cavidades del molde
 * @param n_correderas Número de correderas/colapsables
 * @param acabado_spi  Norma SPI de acabado
 * @param tolerancia   Nivel de tolerancia
 * @param f  Mapa de factores_recargo (clave→valor)
 */
export function estimarHorasParametrico(
  bbox_x_mm: number,
  bbox_y_mm: number,
  bbox_z_mm: number,
  complejidad: number,
  n_cavidades: number,
  n_correderas: number,
  acabado_spi: AcabadoSPI,
  tolerancia: Tolerancia,
  f: Record<string, number>
): HorasProceso {
  if (complejidad < 1 || complejidad > 10) {
    throw new ErrorCalculo(`complejidad debe estar entre 1 y 10, recibido: ${complejidad}`);
  }

  // ── Variables derivadas ──────────────────────────────────
  // V_bbox en cm³ normalizado a "100 cm³ = 1"  →  escala sublineal (economías de escala)
  const V_cm3 = (bbox_x_mm / 10) * (bbox_y_mm / 10) * (bbox_z_mm / 10);
  const V_norm = V_cm3 / 100;                               // [adimensional]
  const fc = complejidad / 5;                               // = 1 cuando complejidad = 5
  const k_comp_exp = f['k_comp_exp'] ?? 1.2;

  // Área de huella (footprint) de la cavidad en cm²
  const A_huella_cm2 = (bbox_x_mm / 10) * (bbox_y_mm / 10);
  // Área superficial de la cavidad por molde (B-D aproximation: 2.2 × huella × n_cav)
  const A_cav_cm2 = A_huella_cm2 * (f['h_pulido_factor_cav_area'] ?? 2.2) * n_cavidades;

  // ── Diseño ───────────────────────────────────────────────
  // H_diseño = (k_base + k_cav × n_cav + k_cor × n_cor) × (complejidad/5)^k_exp
  const H_diseno_base =
    (f['k_base_diseno'] ?? 25)
    + (f['k_cav_diseno'] ?? 8) * n_cavidades
    + (f['k_corredera_diseno'] ?? 12) * n_correderas;
  const diseno = H_diseno_base * fc ** k_comp_exp;

  // ── Fresado CNC ──────────────────────────────────────────
  // H_fresado = k × V_norm^exp_vol × (comp/5)^exp_comp × √n_cav
  const k_fr = f['k_fresado_A'] ?? 12;
  const exp_vol_fr = f['k_fresado_exp_vol'] ?? 0.4;
  const exp_comp_fr = f['k_fresado_exp_comp'] ?? 1.0;
  const fresado = k_fr * V_norm ** exp_vol_fr * fc ** exp_comp_fr * Math.sqrt(n_cavidades);

  // ── Torneado CNC ─────────────────────────────────────────
  // H_torneado = k × V_norm^exp_vol  (independiente de complejidad y cavidades)
  const torneado = (f['k_torneado_A'] ?? 3.0) * V_norm ** (f['k_torneado_exp_vol'] ?? 0.3);

  // ── Taladrado profundo (canales de refrigeración) ────────
  // H_taladrado = k × A_huella_cm2 × n_cav   (más circuitos cuantas más cavidades)
  const taladrado_refrigeracion = (f['k_taladrado_A'] ?? 0.12) * A_huella_cm2 * n_cavidades;

  // ── EDM penetración ──────────────────────────────────────
  // H_edm_pen = k × (comp/5) × n_cav
  const edm_penetracion = (f['k_edm_pen_A'] ?? 4.0) * fc * n_cavidades;

  // ── EDM hilo (WEDM) ──────────────────────────────────────
  // H_edm_hilo = k × (comp/5)   (principalmente para particiones y placas)
  const edm_hilo = (f['k_edm_hilo_A'] ?? 1.5) * fc;

  // ── Rectificado ──────────────────────────────────────────
  // H_rect = k × A_huella_cm2   (superficies de partición)
  const rectificado = (f['k_rect_A'] ?? 0.04) * A_huella_cm2;

  // ── Pulido (C_acabado) ───────────────────────────────────
  // Horas según grado SPI (h/cm² × A_superficie_cavidad)
  const grupo_spi = acabado_spi[0] as 'A' | 'B' | 'C' | 'D';
  const h_por_cm2: Record<string, number> = {
    A: f['h_pulido_A_cm2'] ?? 0.18,
    B: f['h_pulido_B_cm2'] ?? 0.07,
    C: f['h_pulido_C_cm2'] ?? 0.02,
    D: 0,   // texturizado subcontratado; coste imputado como recargo aparte
  };
  const pulido = h_por_cm2[grupo_spi] * A_cav_cm2;

  // ── Montaje y ajuste ─────────────────────────────────────
  const montaje =
    (f['k_montaje'] ?? 8)
    + (f['k_montaje_cav_extra'] ?? 3) * (n_cavidades - 1)
    + (f['k_montaje_corredera'] ?? 5) * n_correderas;

  // ── Pruebas de inyección (tryout) ────────────────────────
  const pruebas =
    (f['k_pruebas'] ?? 4)
    + (f['k_pruebas_cav'] ?? 1) * n_cavidades
    + (f['k_pruebas_corredera'] ?? 2) * n_correderas;

  return {
    diseno:                  round(diseno),
    fresado:                 round(fresado),
    torneado:                round(torneado),
    taladrado_refrigeracion: round(taladrado_refrigeracion),
    edm_penetracion:         round(edm_penetracion),
    edm_hilo:                round(edm_hilo),
    rectificado:             round(rectificado),
    pulido:                  round(pulido),
    montaje:                 round(montaje),
    pruebas:                 round(pruebas),
  };
}

// ── Modo experto ─────────────────────────────────────────────

/**
 * En modo experto el usuario conoce las horas reales por proceso.
 * Se validan y rellenan con 0 los campos omitidos.
 */
export function resolverHorasExperto(parcial: Partial<HorasProceso>): HorasProceso {
  const claves: (keyof HorasProceso)[] = [
    'diseno', 'fresado', 'torneado', 'taladrado_refrigeracion',
    'edm_penetracion', 'edm_hilo', 'rectificado', 'pulido', 'montaje', 'pruebas',
  ];
  const resultado = {} as HorasProceso;
  for (const k of claves) {
    const v = parcial[k] ?? 0;
    if (v < 0) throw new ErrorCalculo(`Horas negativas en proceso "${k}": ${v}`);
    resultado[k] = v;
  }
  return resultado;
}

function round(n: number, d = 2) { return Math.round(n * 10 ** d) / 10 ** d; }
