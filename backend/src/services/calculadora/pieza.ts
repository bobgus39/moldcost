/**
 * Módulo puro: tiempo de ciclo y coste por pieza.
 *
 * Fórmulas exactas del documento:
 *
 *   Tiempo de enfriamiento (Kunze / placa plana infinita):
 *     t_enf = (s² / π²α) · ln[(4/π) · (T_masa - T_molde) / (T_expulsion - T_molde)]
 *     donde s = semiespesor de pared en metros
 *           α = difusividad térmica en m²/s
 *
 *     Ref: Rosato D.V. "Injection Molding Handbook" 3ª ed. (2000) cap. 7;
 *          Kühnert I. "Kunststoffverarbeitung" (2019) §4.3
 *
 *   t_ciclo = t_inyeccion + t_enf + t_apertura
 *
 *   C_resina = (m_pieza + m_colada/n) × (1 + merma) × precio_resina / 1000
 *                ↑ en gramos                                          ↑ g→kg
 *
 *   C_maquina = (t_ciclo/3600) × tarifa_maquina / n_cavidades
 *
 *   C_pieza = C_resina + C_maquina + C_manoobra + (C_molde_total / N_total_piezas)
 */

import { EntradaPieza, DesglosePieza, ErrorCalculo } from './types';

function r(n: number, d = 4) { return Math.round(n * 10 ** d) / 10 ** d; }

// ── Validación ────────────────────────────────────────────────

function validar(e: EntradaPieza): void {
  if (e.masa_pieza_g <= 0)
    throw new ErrorCalculo(`masa_pieza_g debe ser > 0, recibido: ${e.masa_pieza_g}`);
  if (e.espesor_max_mm <= 0)
    throw new ErrorCalculo(`espesor_max_mm debe ser > 0, recibido: ${e.espesor_max_mm}`);
  if (e.n_cavidades < 1)
    throw new ErrorCalculo('n_cavidades debe ser ≥ 1');
  if (e.t_inyeccion_s < 0)
    throw new ErrorCalculo('t_inyeccion_s no puede ser negativo');
  if (e.t_apertura_s < 0)
    throw new ErrorCalculo('t_apertura_s no puede ser negativo');
  if (e.N_total_piezas < 1)
    throw new ErrorCalculo('N_total_piezas debe ser ≥ 1');
  if (e.merma_decimal < 0 || e.merma_decimal > 1)
    throw new ErrorCalculo(`merma_decimal fuera de rango [0,1]: ${e.merma_decimal}`);

  const { temp_expulsion_c, temp_molde_c, temp_masa_c } = e.resina;
  if (temp_expulsion_c <= temp_molde_c) {
    throw new ErrorCalculo(
      `T_expulsion (${temp_expulsion_c}°C) debe ser mayor que T_molde (${temp_molde_c}°C)`
    );
  }
  if (temp_masa_c <= temp_molde_c) {
    throw new ErrorCalculo(
      `T_masa (${temp_masa_c}°C) debe ser mayor que T_molde (${temp_molde_c}°C)`
    );
  }
  if (e.resina.difusividad_termica_m2s <= 0) {
    throw new ErrorCalculo('difusividad_termica_m2s debe ser > 0');
  }
}

// ── Cálculo ───────────────────────────────────────────────────

export function calcularPieza(e: EntradaPieza): DesglosePieza {
  validar(e);

  const { resina } = e;

  // ── Tiempo de enfriamiento (Kunze) ───────────────────────────
  // s = semiespesor de pared en metros
  const s_m = (e.espesor_max_mm / 2) / 1000;
  const α   = resina.difusividad_termica_m2s;

  const lnArg =
    (4 / Math.PI)
    * (resina.temp_masa_c - resina.temp_molde_c)
    / (resina.temp_expulsion_c - resina.temp_molde_c);

  // lnArg > 1 siempre cuando el proceso es físicamente válido (ya validado)
  const t_enfriamiento_s = (s_m ** 2 / (Math.PI ** 2 * α)) * Math.log(lnArg);

  // ── Tiempo de ciclo ──────────────────────────────────────────
  const t_ciclo_s = e.t_inyeccion_s + t_enfriamiento_s + e.t_apertura_s;
  const piezas_hora = (3600 / t_ciclo_s) * e.n_cavidades;

  // ── C_resina ─────────────────────────────────────────────────
  // (m_pieza + m_colada/n) × (1 + merma) × precio_kg / 1000   [g→kg]
  const masa_total_g = e.masa_pieza_g + e.masa_colada_g / e.n_cavidades;
  const c_resina = (masa_total_g * (1 + e.merma_decimal) * resina.precio_kg_eur) / 1000;

  // ── C_maquina ────────────────────────────────────────────────
  const c_maquina = (t_ciclo_s / 3600) * e.tarifa_maquina_eur_h / e.n_cavidades;

  // ── C_mano_obra ──────────────────────────────────────────────
  const c_mano_obra =
    (t_ciclo_s / 3600) * e.tarifa_mano_obra_eur_h * e.operarios_por_maquina / e.n_cavidades;

  // ── C_amortización del molde ─────────────────────────────────
  const c_amortizacion_molde = e.c_molde_total / e.N_total_piezas;

  // ── Total ────────────────────────────────────────────────────
  const c_pieza_total = c_resina + c_maquina + c_mano_obra + c_amortizacion_molde;

  return {
    t_enfriamiento_s: r(t_enfriamiento_s),
    t_ciclo_s:        r(t_ciclo_s),
    piezas_hora:      r(piezas_hora, 1),
    c_resina:              r(c_resina),
    c_maquina:             r(c_maquina),
    c_mano_obra:           r(c_mano_obra),
    c_amortizacion_molde:  r(c_amortizacion_molde),
    c_pieza_total:         r(c_pieza_total),
  };
}
