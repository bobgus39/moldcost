import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Accordion, AccordionItem,
  Button, Card, CardBody, CardHeader,
  Divider, Spinner,
} from '@heroui/react';
import { obtenerPresupuesto } from '../services/presupuestos.service';
import type { PresupuestoDetalle } from '../types/presupuesto.types';

function eur(n: number, d = 2) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: d,
  }).format(n);
}

function Fila({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex justify-between py-2 border-b border-default-100 last:border-0">
      <span className="text-default-600 text-sm">{label}</span>
      <span className="font-medium text-sm">{valor}</span>
    </div>
  );
}

export default function DetallePresupuesto() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [p, setP] = useState<PresupuestoDetalle | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!id) return;
    obtenerPresupuesto(Number(id))
      .then(setP)
      .finally(() => setCargando(false));
  }, [id]);

  if (cargando) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!p) return <p className="text-center py-10 text-danger">Presupuesto no encontrado</p>;

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto">
      <div className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold break-words">{p.pieza_nombre}</h1>
          <p className="text-sm text-default-500 break-words">{p.proyecto_nombre}</p>
        </div>
        <Button
          variant="flat"
          size="sm"
          className="self-start shrink-0"
          onPress={() => navigate('/presupuestos')}
        >
          ← Volver
        </Button>
      </div>

      <Card>
        <CardHeader><p className="font-semibold">Resumen</p></CardHeader>
        <Divider />
        <CardBody>
          <Fila label="Resina"             valor={p.resina_abreviatura} />
          <Fila label="Acero del molde"    valor={p.acero_designacion} />
          <Fila label="Nº de cavidades"    valor={String(p.n_cavidades)} />
          <Fila label="Volumen producción" valor={`${p.volumen_produccion.toLocaleString('es-ES')} piezas`} />
          <Fila label="Margen comercial"   valor={`${p.margen_pct} %`} />
          <Fila label="Fecha"              valor={new Date(p.fecha).toLocaleDateString('es-ES')} />
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="border border-default-200 shadow-none">
          <CardBody className="gap-1">
            <p className="text-xs text-default-500 uppercase font-medium">Coste total molde</p>
            <p className="text-2xl font-bold text-primary">{eur(p.coste_molde_eur)}</p>
          </CardBody>
        </Card>
        <Card className="border border-default-200 shadow-none">
          <CardBody className="gap-1">
            <p className="text-xs text-default-500 uppercase font-medium">Coste por pieza</p>
            <p className="text-2xl font-bold text-success">{eur(p.coste_pieza_eur, 4)}</p>
          </CardBody>
        </Card>
      </div>

      {p.desglose_json && (
        <Accordion variant="bordered" selectionMode="multiple">
          <AccordionItem key="snapshot" aria-label="Coeficientes aplicados" title="Trazabilidad — coeficientes aplicados">
            <p className="text-xs text-default-500 mb-3">
              Valores inmutables registrados en el momento del cálculo.
            </p>
            <Divider className="mb-3" />
            <p className="text-xs font-medium uppercase mb-2 text-default-600">Tarifas (€/h)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs mb-4">
              {Object.entries(p.desglose_json.snapshot.tarifas).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-default-500 truncate">{k}</span>
                  <span className="font-mono font-medium shrink-0">{v}</span>
                </div>
              ))}
            </div>
            <p className="text-xs font-medium uppercase mb-2 text-default-600">Factores</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {Object.entries(p.desglose_json.snapshot.factores).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-default-500 truncate">{k}</span>
                  <span className="font-mono font-medium shrink-0">{v}</span>
                </div>
              ))}
            </div>
          </AccordionItem>
        </Accordion>
      )}
    </div>
  );
}
