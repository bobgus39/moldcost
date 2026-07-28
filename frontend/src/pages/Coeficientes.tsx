import { useEffect, useState } from 'react';
import {
  Card, CardBody, CardHeader, Spinner, Divider, Chip, Button,
  Modal, ModalContent, ModalHeader, ModalBody, ModalFooter,
  Input, Textarea, useDisclosure,
} from '@heroui/react';
import { listarCoeficientes, actualizarCoeficiente, obtenerHistorial } from '../services/coeficientes.service';
import type { Coeficiente, HistorialCoeficiente, ActualizarCoeficienteDto } from '../types/coeficiente.types';

const COLORES_CATEGORIA: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'danger'> = {
  maquinaria: 'primary',
  mano_de_obra: 'secondary',
  molde: 'success',
  inyeccion: 'warning',
  overhead: 'danger',
};

export default function Coeficientes() {
  const [coeficientes, setCoeficientes] = useState<Coeficiente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [seleccionado, setSeleccionado] = useState<Coeficiente | null>(null);
  const [historial, setHistorial] = useState<HistorialCoeficiente[]>([]);
  const [form, setForm] = useState<ActualizarCoeficienteDto>({ valor: 0, fuente: '', motivo: '' });
  const [guardando, setGuardando] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  useEffect(() => {
    listarCoeficientes()
      .then(setCoeficientes)
      .finally(() => setCargando(false));
  }, []);

  async function abrirModal(c: Coeficiente) {
    setSeleccionado(c);
    setForm({ valor: c.valor, fuente: c.fuente, motivo: '' });
    const h = await obtenerHistorial(c.id);
    setHistorial(h);
    onOpen();
  }

  async function handleGuardar() {
    if (!seleccionado) return;
    setGuardando(true);
    await actualizarCoeficiente(seleccionado.id, form);
    setCoeficientes(prev =>
      prev.map(c => c.id === seleccionado.id ? { ...c, valor: form.valor, fuente: form.fuente } : c)
    );
    setGuardando(false);
    onClose();
  }

  const porCategoria = coeficientes.reduce<Record<string, Coeficiente[]>>((acc, c) => {
    (acc[c.categoria] ??= []).push(c);
    return acc;
  }, {});

  if (cargando) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl sm:text-2xl font-bold">Coeficientes de coste</h1>
      <p className="text-gray-600 text-sm">
        Todos los valores provienen de la base de datos y se pueden editar. Cada cambio queda registrado con su fuente y motivo.
      </p>

      {Object.entries(porCategoria).map(([categoria, items]) => (
        <Card key={categoria}>
          <CardHeader className="flex items-center gap-2">
            <Chip color={COLORES_CATEGORIA[categoria]} variant="flat">
              {categoria.replace('_', ' ')}
            </Chip>
          </CardHeader>
          <Divider />
          <CardBody className="flex flex-col gap-2">
            {items.map(c => (
              <div
                key={c.id}
                className="flex flex-col sm:flex-row sm:justify-between sm:items-center py-2 border-b last:border-0 gap-2 sm:gap-4"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium break-words">{c.nombre}</p>
                  <p className="text-xs text-gray-500 break-words">{c.descripcion}</p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="font-mono font-semibold whitespace-nowrap">
                      {c.valor} <span className="text-gray-400 text-sm">{c.unidad}</span>
                    </p>
                    <p className="text-xs text-gray-400 whitespace-nowrap">
                      {new Date(c.fecha_actualizacion).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                  <Button size="sm" variant="flat" className="shrink-0" onPress={() => abrirModal(c)}>
                    Editar
                  </Button>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      ))}

      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="lg"
        placement="center"
        scrollBehavior="inside"
        classNames={{ base: 'mx-2 my-2 sm:mx-6 max-h-[92dvh]' }}
      >
        <ModalContent>
          <ModalHeader>{seleccionado?.nombre}</ModalHeader>
          <ModalBody className="flex flex-col gap-3">
            <Input
              label={`Nuevo valor (${seleccionado?.unidad})`}
              type="number"
              step="any"
              value={String(form.valor)}
              onValueChange={v => setForm(prev => ({ ...prev, valor: Number(v) }))}
            />
            <Input
              label="Fuente del nuevo valor"
              placeholder="Ej: Tarifa proveedor X 2025"
              value={form.fuente}
              onValueChange={v => setForm(prev => ({ ...prev, fuente: v }))}
            />
            <Textarea
              label="Motivo del cambio"
              placeholder="Explica por qué se actualiza este coeficiente"
              value={form.motivo}
              onValueChange={v => setForm(prev => ({ ...prev, motivo: v }))}
            />
            {historial.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-1">Historial de cambios</p>
                <div className="flex flex-col gap-1 max-h-36 overflow-y-auto text-xs text-gray-600">
                  {historial.map(h => (
                    <p key={h.id}>
                      {new Date(h.fecha_cambio).toLocaleDateString('es-ES')} —{' '}
                      {h.valor_anterior} → {h.valor_nuevo} · {h.motivo}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="flat" onPress={onClose}>Cancelar</Button>
            <Button
              color="primary"
              isLoading={guardando}
              isDisabled={!form.motivo || !form.fuente}
              onPress={handleGuardar}
            >
              Guardar
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
