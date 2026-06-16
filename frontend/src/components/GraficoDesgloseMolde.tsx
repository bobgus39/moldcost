import { useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { Button } from '@heroui/react';
import type { DesgloseMolde } from '../types/presupuesto.types';

const COLORES = ['#0070F3', '#00B74A', '#F5A623', '#FF4785', '#7928CA', '#17C964'];

const RADIAN = Math.PI / 180;

function eur(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
}

interface LabelProps {
  cx: number; cy: number; midAngle: number;
  innerRadius: number; outerRadius: number;
  name: string; percent: number;
}

function LabelSector({ cx, cy, midAngle, innerRadius, outerRadius, name, percent }: LabelProps) {
  if (percent < 0.04) return null;
  const r = innerRadius + (outerRadius - innerRadius) * 1.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x} y={y}
      fill="#374151"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontSize={11}
    >
      {`${name} ${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

export default function GraficoDesgloseMolde({ desglose: d }: { desglose: DesgloseMolde }) {
  const [tipo, setTipo] = useState<'tarta' | 'barras'>('tarta');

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
      <div className="flex justify-between items-center mb-3">
        <p className="text-xs text-default-500">
          Subtotal sin overhead ni margen:{' '}
          {eur(data.reduce((s, i) => s + i.valor, 0))}
        </p>
        <div className="flex gap-1">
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

      <ResponsiveContainer width="100%" height={280}>
        {tipo === 'tarta' ? (
          <PieChart>
            <Pie
              data={data}
              dataKey="valor"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={85}
              labelLine
              label={LabelSector}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORES[i % COLORES.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v: number) => [eur(v), 'Coste']} />
          </PieChart>
        ) : (
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 5, right: 20, left: 80, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k €`} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v: number) => [eur(v), 'Coste']} />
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
