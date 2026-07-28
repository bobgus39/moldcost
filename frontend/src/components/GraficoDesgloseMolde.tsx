import { useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { Button } from '@heroui/react';
import { useEsMovil } from '../hooks/useMediaQuery';
import type { PieLabelRenderProps } from 'recharts';
import type { DesgloseMolde } from '../types/presupuesto.types';

const COLORES = ['#0070F3', '#00B74A', '#F5A623', '#FF4785', '#7928CA', '#17C964'];

const RADIAN = Math.PI / 180;

/** Recharts entrega las coordenadas como number | string | undefined. */
function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function eur(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
}

/**
 * En pantallas anchas la etiqueta lleva nombre + porcentaje fuera del sector.
 * En móvil no hay espacio horizontal: solo el porcentaje, dentro del sector,
 * y los nombres se leen en la leyenda.
 */
function crearLabel(esMovil: boolean) {
  return function LabelSector(props: PieLabelRenderProps) {
    const cx = num(props.cx), cy = num(props.cy);
    const midAngle = num(props.midAngle);
    const innerRadius = num(props.innerRadius), outerRadius = num(props.outerRadius);
    const percent = num(props.percent);

    if (percent < (esMovil ? 0.06 : 0.04)) return null;
    const factor = esMovil ? 0.65 : 1.5;
    const r = innerRadius + (outerRadius - innerRadius) * factor;
    const x = cx + r * Math.cos(-midAngle * RADIAN);
    const y = cy + r * Math.sin(-midAngle * RADIAN);
    const pct = `${(percent * 100).toFixed(0)}%`;
    return (
      <text
        x={x} y={y}
        fill={esMovil ? '#ffffff' : '#374151'}
        fontWeight={esMovil ? 600 : 400}
        textAnchor={esMovil ? 'middle' : x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        fontSize={esMovil ? 10 : 11}
      >
        {esMovil ? pct : `${props.name} ${pct}`}
      </text>
    );
  };
}

export default function GraficoDesgloseMolde({ desglose: d }: { desglose: DesgloseMolde }) {
  const [tipo, setTipo] = useState<'tarta' | 'barras'>('tarta');
  const esMovil = useEsMovil();

  const data = [
    { name: 'Diseño',     valor: d.c_diseno },
    { name: 'Material',   valor: d.c_material.total },
    { name: 'Mecanizado', valor: d.c_mecanizado.total },
    { name: 'Acabado',    valor: d.c_acabado.total },
    { name: 'Montaje',    valor: d.c_montaje },
    { name: 'Pruebas',    valor: d.c_pruebas },
  ].filter(item => item.valor > 0);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3">
        <p className="text-xs text-default-500">
          Subtotal sin overhead ni margen:{' '}
          {eur(data.reduce((s, i) => s + i.valor, 0))}
        </p>
        <div className="flex gap-1 shrink-0">
          <Button
            size="sm"
            variant={tipo === 'tarta' ? 'solid' : 'flat'}
            color="primary"
            onPress={() => setTipo('tarta')}
          >
            Tarta
          </Button>
          <Button
            size="sm"
            variant={tipo === 'barras' ? 'solid' : 'flat'}
            color="primary"
            onPress={() => setTipo('barras')}
          >
            Barras
          </Button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={esMovil ? 300 : 280}>
        {tipo === 'tarta' ? (
          <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
            <Pie
              data={data}
              dataKey="valor"
              nameKey="name"
              cx="50%"
              cy={esMovil ? '42%' : '50%'}
              outerRadius={esMovil ? 78 : 85}
              labelLine={!esMovil}
              label={crearLabel(esMovil)}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORES[i % COLORES.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => [eur(num(v)), 'Coste']} />
            {esMovil && (
              <Legend
                verticalAlign="bottom"
                iconSize={9}
                wrapperStyle={{ fontSize: 11, lineHeight: '18px' }}
              />
            )}
          </PieChart>
        ) : (
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 5, right: esMovil ? 12 : 20, left: esMovil ? 42 : 80, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fontSize: esMovil ? 10 : 12 }}
              tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k €`}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={esMovil ? 74 : 80}
              tick={{ fontSize: esMovil ? 10 : 12 }}
            />
            <Tooltip formatter={(v) => [eur(num(v)), 'Coste']} />
            <Bar dataKey="valor" name="Coste" radius={[0, 4, 4, 0]}>
              {data.map((_, i) => (
                <Cell key={i} fill={COLORES[i % COLORES.length]} />
              ))}
            </Bar>
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
