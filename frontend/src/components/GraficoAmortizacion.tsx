import { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { Input } from '@heroui/react';
import type { DesgloseMolde, DesglosePieza } from '../types/presupuesto.types';

const PUNTOS = [1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1_000_000];

function xFmt(n: number) {
  return n >= 1_000_000 ? `${n / 1_000_000}M` : `${n / 1_000}k`;
}

function eurN(n: number) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: 4,
  }).format(n);
}

export default function GraficoAmortizacion({
  desgloseMolde: dm,
  desglosePieza: dp,
}: {
  desgloseMolde: DesgloseMolde;
  desglosePieza: DesglosePieza;
}) {
  const [costoAltStr, setCostoAltStr] = useState('');

  const cRunning = dp.c_resina + dp.c_maquina + dp.c_mano_obra;
  const cMolde = dm.c_molde_total;
  const cAlt = Number(costoAltStr) || 0;

  const data = PUNTOS.map((n) => ({
    n,
    im: +(cRunning + cMolde / n).toFixed(6),
    ...(cAlt > 0 ? { alt: cAlt } : {}),
  }));

  const breakEvenN = cAlt > cRunning
    ? Math.ceil(cMolde / (cAlt - cRunning))
    : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-64">
          <Input
            label="Proceso alternativo (p. ej. impresión 3D)"
            labelPlacement="outside"
            placeholder="ej. 8.50"
            endContent={<span className="text-default-400 text-sm shrink-0">€/pieza</span>}
            size="sm"
            type="number"
            min={0}
            step={0.01}
            value={costoAltStr}
            onValueChange={setCostoAltStr}
            description="Deja vacío para ocultar la referencia"
          />
        </div>
        {breakEvenN !== null && breakEvenN <= PUNTOS[PUNTOS.length - 1] && (
          <p className="text-sm text-success-600 font-semibold pb-1">
            Break-even: {breakEvenN.toLocaleString('es-ES')} piezas
          </p>
        )}
        {cAlt > 0 && cAlt <= cRunning && (
          <p className="text-sm text-warning-600 pb-1">
            El proceso alternativo siempre cuesta más que la inyección
          </p>
        )}
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="n"
            type="number"
            scale="log"
            domain={[PUNTOS[0], PUNTOS[PUNTOS.length - 1]]}
            ticks={PUNTOS}
            tickFormatter={xFmt}
            allowDataOverflow
          />
          <YAxis
            tickFormatter={(v: number) => `${v.toFixed(3)} €`}
            width={78}
          />
          <Tooltip
            formatter={(v: number, name: string) => [eurN(v), name]}
            labelFormatter={(n: number) =>
              `N = ${Number(n).toLocaleString('es-ES')} piezas`
            }
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="im"
            name="Inyección"
            stroke="#0070F3"
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
          {cAlt > 0 && (
            <Line
              type="monotone"
              dataKey="alt"
              name="Proceso alternativo"
              stroke="#F5A623"
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={false}
            />
          )}
          {breakEvenN !== null && breakEvenN <= PUNTOS[PUNTOS.length - 1] && (
            <ReferenceLine
              x={breakEvenN}
              stroke="#00B74A"
              strokeDasharray="5 4"
              label={{
                value: `Break-even: ${breakEvenN.toLocaleString('es-ES')} pzas`,
                position: 'insideTopRight',
                fill: '#00B74A',
                fontSize: 11,
              }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
