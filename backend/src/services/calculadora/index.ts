/**
 * Motor de cálculo — punto de entrada público.
 * Re-exporta las funciones de módulo puro y expone presupuestoCompleto().
 */

export { calcularMolde } from './molde';
export { calcularPieza } from './pieza';
export * from './types';

import { calcularMolde } from './molde';
import { calcularPieza } from './pieza';
import type {
  EntradaMolde, EntradaPieza, ResultadoCompleto,
} from './types';

/** Combina molde + pieza en un resultado único con snapshot de trazabilidad */
export function calcularPresupuestoCompleto(
  entradaMolde: EntradaMolde,
  entradaPieza: Omit<EntradaPieza, 'c_molde_total'>
): ResultadoCompleto {
  const desglose_molde = calcularMolde(entradaMolde);

  const desglose_pieza = calcularPieza({
    ...entradaPieza,
    c_molde_total: desglose_molde.c_molde_total,
  });

  return {
    desglose_molde,
    desglose_pieza,
    snapshot: {
      modo_horas: entradaMolde.modo_horas,
      acero: entradaMolde.acero,
      resina: entradaPieza.resina,
      tarifas: { ...entradaMolde.tarifas },
      factores: { ...entradaMolde.factores },
    },
  };
}
