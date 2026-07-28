import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, CardBody, Chip, Spinner } from '@heroui/react';
import { listarPresupuestos, eliminarPresupuesto } from '../services/presupuestos.service';
import type { PresupuestoResumen } from '../types/presupuesto.types';

export default function ListaPresupuestos() {
  const navigate = useNavigate();
  const [presupuestos, setPresupuestos] = useState<PresupuestoResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listarPresupuestos()
      .then(setPresupuestos)
      .catch(() => setError('No se pudieron cargar los presupuestos'))
      .finally(() => setCargando(false));
  }, []);

  async function handleEliminar(e: React.MouseEvent, id: number) {
    e.stopPropagation();
    if (!confirm('¿Eliminar este presupuesto?')) return;
    await eliminarPresupuesto(id);
    setPresupuestos(prev => prev.filter(p => p.id !== id));
  }

  if (cargando) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (error) return <p className="text-danger text-center py-10">{error}</p>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h1 className="text-xl sm:text-2xl font-bold">Presupuestos guardados</h1>
        <div className="flex gap-2 shrink-0">
          <Button
            as="a"
            href="/api/admin/exportar-csv"
            target="_blank"
            variant="flat"
            color="default"
            size="sm"
            className="flex-1 sm:flex-none"
          >
            Exportar CSV
          </Button>
          <Button
            color="primary"
            size="sm"
            className="flex-1 sm:flex-none"
            onPress={() => navigate('/presupuestos/nuevo')}
          >
            + Nuevo
          </Button>
        </div>
      </div>

      {presupuestos.length === 0 ? (
        <p className="text-gray-500 text-center py-12">Aún no hay presupuestos. ¡Crea el primero!</p>
      ) : (
        presupuestos.map(p => (
          <Card key={p.id} isPressable onPress={() => navigate(`/presupuestos/${p.id}`)}>
            <CardBody className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
              <div className="min-w-0 flex-1 text-left">
                <p className="font-semibold break-words">{p.pieza_nombre}</p>
                <div className="text-sm text-gray-500 flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-0.5">
                  <span className="break-words">
                    {p.proyecto_nombre} · {p.resina_abreviatura} / {p.acero_designacion}
                  </span>
                  <Chip size="sm" variant="flat">{p.n_cavidades} cav.</Chip>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:gap-4 shrink-0">
                <div className="text-left sm:text-right">
                  <p className="font-semibold whitespace-nowrap">
                    {p.coste_molde_eur.toLocaleString('es-ES')} €
                  </p>
                  <p className="text-sm text-gray-500 whitespace-nowrap">
                    {p.coste_pieza_eur.toFixed(4)} €/pieza
                  </p>
                </div>
                <Button
                  size="sm"
                  color="danger"
                  variant="flat"
                  className="shrink-0"
                  onPress={(e) => handleEliminar(e as unknown as React.MouseEvent, p.id)}
                >
                  Eliminar
                </Button>
              </div>
            </CardBody>
          </Card>
        ))
      )}
    </div>
  );
}
