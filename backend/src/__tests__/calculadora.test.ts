/**
 * Tests del motor de cálculo — caso conocido: tapa de PP, 60 g, 2 cavidades.
 *
 * Son tests puramente unitarios (sin BD, sin Express).
 * Todos los coeficientes se pasan como mapas literales para reproducibilidad.
 */

import { describe, it, expect } from 'vitest';
import { calcularPieza } from '../services/calculadora/pieza';
import { calcularMolde } from '../services/calculadora/molde';
import { estimarHorasParametrico, resolverHorasExperto } from '../services/calculadora/horas';
import { ErrorCalculo } from '../services/calculadora/types';
import type { DatosResina, DatosAcero, EntradaMolde, EntradaPieza } from '../services/calculadora/types';

// ── Fixtures compartidos ─────────────────────────────────────────────────────

const RESINA_PP: DatosResina = {
  abreviatura: 'PP',
  densidad_g_cm3: 0.91,
  difusividad_termica_m2s: 9.6e-8,
  temp_masa_c: 230,
  temp_molde_c: 30,
  temp_expulsion_c: 100,
  precio_kg_eur: 1.30,
};

const ACERO_P20: DatosAcero = {
  designacion: 'P20',
  precio_kg_eur: 4.75,
  densidad_g_cm3: 7.85,
};

const TARIFAS: Record<string, number> = {
  diseno_cad_cam: 55,
  fresado_cnc_3ejes: 50,
  torneado_cnc: 45,
  taladrado_profundo: 50,
  edm_penetracion: 57.5,
  edm_hilo: 55,
  rectificado: 50,
  pulido_manual: 37.5,
  montaje_ajuste: 42.5,
  prueba_inyeccion: 90,
};

const FACTORES: Record<string, number> = {
  // tolerancia
  factor_tolerancia_normal: 1.0,
  factor_tolerancia_fina: 1.25,
  factor_tolerancia_muy_fina: 1.45,
  // overhead y merma
  overhead_produccion: 0.20,
  merma_canal_colada: 0.05,
  // recargos SPI (% sobre c_material + c_mecanizado)
  recargo_acabado_A: 0.12,
  recargo_acabado_B: 0.06,
  recargo_acabado_C: 0.03,
  recargo_acabado_D: 0.08,
  // material
  margen_portamolde_mm: 60,
  factor_altura_portamolde: 3.0,
  precio_kg_portamolde_eur: 3.50,
  factor_bloque_cavidad: 0.25,
  factor_componentes_normalizados: 0.15,
  precio_drop_canal_caliente_eur: 650,
  // paramétricos (usados solo en modo paramétrico)
  k_comp_exp: 1.2,
  k_base_diseno: 25,
  k_cav_diseno: 8,
  k_corredera_diseno: 12,
  k_fresado_A: 12,
  k_fresado_exp_vol: 0.4,
  k_fresado_exp_comp: 1.0,
  k_torneado_A: 3.0,
  k_torneado_exp_vol: 0.3,
  k_taladrado_A: 0.12,
  k_edm_pen_A: 4.0,
  k_edm_hilo_A: 1.5,
  k_rect_A: 0.04,
  h_pulido_factor_cav_area: 2.2,
  h_pulido_A_cm2: 0.18,
  h_pulido_B_cm2: 0.07,
  h_pulido_C_cm2: 0.02,
  k_montaje: 8,
  k_montaje_cav_extra: 3,
  k_montaje_corredera: 5,
  k_pruebas: 4,
  k_pruebas_cav: 1,
  k_pruebas_corredera: 2,
};

// ── calcularPieza ────────────────────────────────────────────────────────────

describe('calcularPieza — tapa PP 60 g, 2 cav', () => {
  const entrada: EntradaPieza = {
    masa_pieza_g: 60,
    masa_colada_g: 0,          // canal caliente → sin colada
    espesor_max_mm: 3,
    resina: RESINA_PP,
    n_cavidades: 2,
    t_inyeccion_s: 3,
    t_apertura_s: 6,
    tarifa_maquina_eur_h: 90,
    tarifa_mano_obra_eur_h: 18,
    operarios_por_maquina: 0.5,
    c_molde_total: 1000,
    N_total_piezas: 50_000,
    merma_decimal: 0.05,
  };

  it('calcula el tiempo de enfriamiento de Kunze correctamente', () => {
    const resultado = calcularPieza(entrada);
    // t_enf = (s²/π²α) × ln[(4/π)(T_masa-T_molde)/(T_exp-T_molde)]
    // Con s=0.0015m, α=9.6e-8, T: 230→30, exp 100°C  →  ≈ 3.07 s
    expect(resultado.t_enfriamiento_s).toBeCloseTo(3.07, 1);
  });

  it('calcula el tiempo de ciclo como suma de los tres tiempos', () => {
    const r = calcularPieza(entrada);
    // t_ciclo = t_inyeccion + t_enf + t_apertura
    expect(r.t_ciclo_s).toBeCloseTo(r.t_enfriamiento_s + 3 + 6, 3);
  });

  it('calcula C_resina correctamente (sin colada, con merma 5 %)', () => {
    const r = calcularPieza(entrada);
    // C_resina = 60g × 1.05 × 1.30 €/kg / 1000 = 0.0819 €
    expect(r.c_resina).toBeCloseTo(0.0819, 4);
  });

  it('el desglose suma el coste por pieza', () => {
    const r = calcularPieza(entrada);
    const suma = r.c_resina + r.c_maquina + r.c_mano_obra + r.c_amortizacion_molde;
    expect(r.c_pieza_total).toBeCloseTo(suma, 4);
  });

  it('C_amortización es C_molde / N_piezas', () => {
    const r = calcularPieza(entrada);
    expect(r.c_amortizacion_molde).toBeCloseTo(1000 / 50_000, 6);
  });

  it('lanza ErrorCalculo si T_expulsion <= T_molde', () => {
    expect(() =>
      calcularPieza({ ...entrada, resina: { ...RESINA_PP, temp_expulsion_c: 30 } })
    ).toThrow(ErrorCalculo);
  });
});

// ── calcularMolde — modo experto ─────────────────────────────────────────────

describe('calcularMolde — modo experto, tolerancia normal', () => {
  const entrada: EntradaMolde = {
    modo_horas: 'experto',
    bbox_x_mm: 150,
    bbox_y_mm: 100,
    bbox_z_mm: 50,
    acabado_spi: 'B2',
    tolerancia: 'normal',
    n_cavidades: 2,
    canal_caliente: false,
    acero: ACERO_P20,
    tarifas: TARIFAS,
    factores: FACTORES,
    margen_pct: 15,
    horas_experto: {
      diseno: 30, fresado: 20, torneado: 5,
      taladrado_refrigeracion: 2, edm_penetracion: 8, edm_hilo: 2,
      rectificado: 1, pulido: 5, montaje: 10, pruebas: 6,
    },
  };

  it('los componentes suman al subtotal del molde', () => {
    const d = calcularMolde(entrada);
    const suma =
      d.c_diseno +
      d.c_material.total +
      d.c_mecanizado.total +
      d.c_acabado.total +
      d.c_montaje +
      d.c_pruebas;
    expect(d.c_molde_subtotal).toBeCloseTo(suma, 1);
  });

  it('C_molde_total = subtotal × (1+overhead) × (1+margen)', () => {
    const d = calcularMolde(entrada);
    const esperado = d.c_molde_subtotal * 1.20 * 1.15;
    expect(d.c_molde_total).toBeCloseTo(esperado, 1);
  });

  it('C_mecanizado.total coincide con la suma de sus partidas sin recargo (tolerancia normal)', () => {
    const d = calcularMolde(entrada);
    const partidas =
      d.c_mecanizado.fresado +
      d.c_mecanizado.torneado +
      d.c_mecanizado.taladrado_refrigeracion +
      d.c_mecanizado.edm_penetracion +
      d.c_mecanizado.edm_hilo +
      d.c_mecanizado.rectificado;
    expect(d.c_mecanizado.subtotal).toBeCloseTo(partidas, 2);
    expect(d.c_mecanizado.recargo_tolerancia).toBe(0);
    expect(d.c_mecanizado.total).toBeCloseTo(partidas, 2);
  });

  it('C_material incluye portamolde, acero cavidad y componentes normalizados', () => {
    const d = calcularMolde(entrada);
    const suma =
      d.c_material.portamolde +
      d.c_material.acero_cavidad +
      d.c_material.componentes_normalizados +
      d.c_material.canal_caliente;
    expect(d.c_material.total).toBeCloseTo(suma, 2);
    expect(d.c_material.canal_caliente).toBe(0);
  });

  it('produce los valores numéricos del caso conocido', () => {
    const d = calcularMolde(entrada);
    // Portamolde: (150+120)×(100+120)×(50×3) mm³ → 244.80 €
    expect(d.c_material.portamolde).toBeCloseTo(244.80, 1);
    // C_diseño: 30 h × 55 €/h = 1650 €
    expect(d.c_diseno).toBe(1650);
    // Subtotal y total
    expect(d.c_molde_subtotal).toBeCloseTo(5179.66, 0);
    expect(d.c_molde_total).toBeCloseTo(7147.93, 0);
  });
});

// ── calcularMolde — tolerancia fina (recargo solo en mec+acabado) ────────────

describe('calcularMolde — tolerancia fina', () => {
  const base: EntradaMolde = {
    modo_horas: 'experto',
    bbox_x_mm: 150, bbox_y_mm: 100, bbox_z_mm: 50,
    acabado_spi: 'B2',
    tolerancia: 'fina',
    n_cavidades: 2,
    canal_caliente: false,
    acero: ACERO_P20,
    tarifas: TARIFAS,
    factores: FACTORES,
    margen_pct: 15,
    horas_experto: {
      diseno: 30, fresado: 20, torneado: 5,
      taladrado_refrigeracion: 2, edm_penetracion: 8, edm_hilo: 2,
      rectificado: 1, pulido: 5, montaje: 10, pruebas: 6,
    },
  };

  it('el recargo de tolerancia solo aumenta C_mecanizado y C_acabado', () => {
    const normal = calcularMolde({ ...base, tolerancia: 'normal' });
    const fina   = calcularMolde({ ...base, tolerancia: 'fina'   });

    // Los componentes no afectados por la tolerancia son idénticos
    expect(fina.c_diseno).toBe(normal.c_diseno);
    expect(fina.c_material.portamolde).toBe(normal.c_material.portamolde);
    expect(fina.c_montaje).toBe(normal.c_montaje);
    expect(fina.c_pruebas).toBe(normal.c_pruebas);

    // C_mecanizado y C_acabado aumentan con 'fina'
    expect(fina.c_mecanizado.total).toBeGreaterThan(normal.c_mecanizado.total);
    expect(fina.c_acabado.total).toBeGreaterThan(normal.c_acabado.total);
  });

  it('el recargo de mecanizado es el 25 % del subtotal de mecanizado', () => {
    const d = calcularMolde(base);
    expect(d.c_mecanizado.recargo_tolerancia).toBeCloseTo(
      d.c_mecanizado.subtotal * 0.25, 1
    );
  });

  it('los componentes suman al subtotal del molde (con tolerancia fina)', () => {
    const d = calcularMolde(base);
    const suma =
      d.c_diseno + d.c_material.total + d.c_mecanizado.total +
      d.c_acabado.total + d.c_montaje + d.c_pruebas;
    expect(d.c_molde_subtotal).toBeCloseTo(suma, 1);
  });
});

// ── calcularMolde — canal caliente ───────────────────────────────────────────

describe('calcularMolde — canal caliente', () => {
  const base: EntradaMolde = {
    modo_horas: 'experto',
    bbox_x_mm: 150, bbox_y_mm: 100, bbox_z_mm: 50,
    acabado_spi: 'B2', tolerancia: 'normal',
    n_cavidades: 2, canal_caliente: true,
    acero: ACERO_P20, tarifas: TARIFAS, factores: FACTORES, margen_pct: 15,
    horas_experto: { diseno: 30, fresado: 20, torneado: 5, taladrado_refrigeracion: 2,
      edm_penetracion: 8, edm_hilo: 2, rectificado: 1, pulido: 5, montaje: 10, pruebas: 6 },
  };

  it('el canal caliente añade 650 €/drop × n_cavidades', () => {
    const d = calcularMolde(base);
    expect(d.c_material.canal_caliente).toBeCloseTo(2 * 650, 2);
  });
});

// ── estimarHorasParametrico ──────────────────────────────────────────────────

describe('estimarHorasParametrico', () => {
  it('con complejidad=5 y 1 cavidad los factores de escala son 1', () => {
    const h = estimarHorasParametrico(
      150, 100, 50,   // bbox mm
      5,              // complejidad = 5 → fc = 1
      1, 0,           // n_cav, n_cor
      'B2', 'normal',
      FACTORES,
    );
    // H_fresado = 12 × (750/100)^0.4 × 1^1 × √1 = 12 × 7.5^0.4
    const esperado_fr = 12 * (7.5 ** 0.4);
    expect(h.fresado).toBeCloseTo(esperado_fr, 0);
    expect(h.montaje).toBe(8);  // k_montaje sin extra cavidades ni correderas
    expect(h.pruebas).toBe(5);  // 4 (base) + 1 (k_pruebas_cav × 1 cav)
  });

  it('lanza ErrorCalculo con complejidad fuera de rango', () => {
    expect(() =>
      estimarHorasParametrico(150, 100, 50, 11, 1, 0, 'B2', 'normal', FACTORES)
    ).toThrow(ErrorCalculo);
  });
});

// ── resolverHorasExperto ─────────────────────────────────────────────────────

describe('resolverHorasExperto', () => {
  it('rellena con 0 las claves omitidas', () => {
    const h = resolverHorasExperto({ diseno: 30, fresado: 20 });
    expect(h.torneado).toBe(0);
    expect(h.edm_hilo).toBe(0);
    expect(h.pruebas).toBe(0);
  });

  it('lanza ErrorCalculo con horas negativas', () => {
    expect(() => resolverHorasExperto({ fresado: -1 })).toThrow(ErrorCalculo);
  });
});
