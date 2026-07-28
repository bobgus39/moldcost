import { useEffect, useState } from 'react';
import { Fragment } from 'react';
import {
  Button, Card, CardBody, CardHeader,
  Chip, Divider, Input, Select, SelectItem,
  Spinner, Tab, Tabs,
} from '@heroui/react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import {
  listarTarifas, actualizarTarifa, historialTarifa,
  listarFactores, actualizarFactor, historialFactor,
  listarResinas, crearResina, actualizarResina, eliminarResina,
  listarAceros, crearAcero, actualizarAcero, eliminarAcero,
  ejecutarSensibilidad,
} from '../services/admin.service';
import { listarPresupuestos } from '../services/presupuestos.service';
import { useEsMovil } from '../hooks/useMediaQuery';
import type {
  TarifaProceso, HistorialTarifa as HistTarifa,
  FactorRecargo, HistorialFactor as HistFactor,
  MaterialResina, MaterialAcero, ResultadoSensibilidad,
} from '../services/admin.service';
import type { PresupuestoResumen } from '../types/presupuesto.types';

// ── Helpers ───────────────────────────────────────────────────────────────────

function eur(n: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
}

function fmtFecha(s: string) {
  return s ? new Date(s).toLocaleDateString('es-ES') : '—';
}

const LABELS_FACTOR: Record<string, string> = {
  overhead_produccion: 'Overhead producción',
  precio_kg_portamolde_eur: 'Precio acero portamolde',
  factor_altura_portamolde: 'Factor altura portamolde',
  factor_bloque_cavidad: 'Factor bloque cavidad',
  k_base_diseno: 'Horas diseño (base)',
  k_cav_diseno: 'Horas diseño (por cav.)',
  k_fresado_A: 'Fresado CNC (escala A)',
  k_edm_pen_A: 'EDM penetración (escala A)',
  k_edm_hilo_A: 'EDM hilo (escala A)',
  h_pulido_A_cm2: 'Pulido (factor área A)',
  h_pulido_B_cm2: 'Pulido (factor área B)',
  k_montaje: 'Horas montaje',
  k_pruebas: 'Horas pruebas',
  factor_tolerancia_fina: 'Recargo tol. fina',
  factor_tolerancia_muy_fina: 'Recargo tol. muy fina',
  factor_componentes_normalizados: 'Factor comp. normalizados',
  diseno_cad_cam: 'Tarifa diseño CAD/CAM',
  fresado_cnc_3ejes: 'Tarifa fresado CNC',
  torneado_cnc: 'Tarifa torneado CNC',
  edm_penetracion: 'Tarifa EDM penetración',
  edm_hilo: 'Tarifa EDM hilo',
  pulido_manual: 'Tarifa pulido manual',
  montaje_ajuste: 'Tarifa montaje/ajuste',
  prueba_inyeccion: 'Tarifa prueba inyección',
};

// ── Tab: Coeficientes ─────────────────────────────────────────────────────────

function TarifaRow({
  t, onSaved,
}: { t: TarifaProceso; onSaved: () => void }) {
  const [editando, setEditando] = useState(false);
  const [val, setVal] = useState(String(t.tarifa_eur_hora));
  const [fuente, setFuente] = useState('');
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [hist, setHist] = useState<HistTarifa[]>([]);
  const [mostrandoHist, setMostrandoHist] = useState(false);

  async function handleSave() {
    if (!fuente.trim() || !motivo.trim()) { setError('Fuente y motivo son obligatorios.'); return; }
    if (isNaN(Number(val)) || Number(val) < 0) { setError('Tarifa inválida.'); return; }
    setGuardando(true);
    try {
      await actualizarTarifa(t.id, { tarifa_eur_hora: Number(val), fuente: fuente.trim(), motivo: motivo.trim() });
      setEditando(false); setFuente(''); setMotivo(''); setError('');
      onSaved();
    } catch { setError('Error al guardar.'); }
    finally { setGuardando(false); }
  }

  async function toggleHist() {
    if (!mostrandoHist) {
      const h = await historialTarifa(t.id);
      setHist(h);
    }
    setMostrandoHist(v => !v);
  }

  return (
    <>
      <tr className="border-b border-default-100 hover:bg-default-50">
        <td className="py-2 pr-3 text-sm font-mono">{t.proceso}</td>
        <td className="py-2 pr-3 text-sm text-right tabular-nums">{t.tarifa_eur_hora} €/h</td>
        <td className="py-2 pr-3 text-xs text-default-500 max-w-[160px] truncate">{t.fuente}</td>
        <td className="py-2 pr-3 text-xs text-default-400">{fmtFecha(t.fecha)}</td>
        <td className="py-2 flex gap-1">
          <Button size="sm" variant="flat" color="primary" onPress={() => { setEditando(v => !v); setVal(String(t.tarifa_eur_hora)); }}>
            Editar
          </Button>
          <Button size="sm" variant="flat" onPress={toggleHist}>
            {mostrandoHist ? 'Ocultar historial' : 'Historial'}
          </Button>
        </td>
      </tr>
      {editando && (
        <tr>
          <td colSpan={5} className="pb-3 pt-1 px-2">
            <Card className="border border-primary-200 shadow-none">
              <CardBody className="flex flex-col gap-3 p-3">
                {error && <p className="text-danger text-xs">{error}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input label="Nueva tarifa (€/h)" labelPlacement="outside" type="number" min={0} step={0.5} value={val} onValueChange={setVal} size="sm" />
                  <Input label="Fuente *" labelPlacement="outside" placeholder="ej. AIMME 2024, cap. 3" value={fuente} onValueChange={setFuente} size="sm" isRequired />
                  <Input label="Motivo del cambio *" labelPlacement="outside" placeholder="ej. Actualización anual" value={motivo} onValueChange={setMotivo} size="sm" isRequired />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" color="primary" isLoading={guardando} onPress={handleSave}>Guardar</Button>
                  <Button size="sm" variant="flat" onPress={() => { setEditando(false); setError(''); }}>Cancelar</Button>
                </div>
              </CardBody>
            </Card>
          </td>
        </tr>
      )}
      {mostrandoHist && hist.length > 0 && (
        <tr>
          <td colSpan={5} className="pb-2 px-2">
            <div className="bg-default-50 rounded-lg p-3 text-xs">
              <p className="font-medium mb-2 text-default-600">Historial de cambios</p>
              {hist.map(h => (
                <div key={h.id} className="flex gap-3 border-b border-default-100 py-1 last:border-0">
                  <span className="text-default-400">{fmtFecha(h.fecha_cambio)}</span>
                  <span>{h.tarifa_anterior} → <strong>{h.tarifa_nueva}</strong> €/h</span>
                  <span className="text-default-500 truncate">{h.motivo}</span>
                  <span className="text-default-400 truncate">Fuente: {h.fuente_nueva}</span>
                </div>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function FactorRow({
  f, onSaved,
}: { f: FactorRecargo; onSaved: () => void }) {
  const [editando, setEditando] = useState(false);
  const [val, setVal] = useState(String(f.valor));
  const [fuente, setFuente] = useState('');
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [hist, setHist] = useState<HistFactor[]>([]);
  const [mostrandoHist, setMostrandoHist] = useState(false);

  async function handleSave() {
    if (!fuente.trim() || !motivo.trim()) { setError('Fuente y motivo son obligatorios.'); return; }
    if (isNaN(Number(val))) { setError('Valor inválido.'); return; }
    setGuardando(true);
    try {
      await actualizarFactor(f.id, { valor: Number(val), fuente: fuente.trim(), motivo: motivo.trim() });
      setEditando(false); setFuente(''); setMotivo(''); setError('');
      onSaved();
    } catch { setError('Error al guardar.'); }
    finally { setGuardando(false); }
  }

  async function toggleHist() {
    if (!mostrandoHist) { setHist(await historialFactor(f.id)); }
    setMostrandoHist(v => !v);
  }

  return (
    <>
      <tr className="border-b border-default-100 hover:bg-default-50">
        <td className="py-2 pr-3 text-xs font-mono">{f.clave}</td>
        <td className="py-2 pr-3 text-sm text-right tabular-nums font-semibold">{f.valor}</td>
        <td className="py-2 pr-3 text-xs text-default-500 max-w-[160px] truncate">{f.descripcion}</td>
        <td className="py-2 pr-3 text-xs text-default-400 truncate max-w-[140px]">{f.fuente}</td>
        <td className="py-2 pr-3 text-xs text-default-400">{fmtFecha(f.fecha)}</td>
        <td className="py-2 flex gap-1">
          <Button size="sm" variant="flat" color="primary" onPress={() => { setEditando(v => !v); setVal(String(f.valor)); }}>Editar</Button>
          <Button size="sm" variant="flat" onPress={toggleHist}>{mostrandoHist ? 'Ocultar' : 'Historial'}</Button>
        </td>
      </tr>
      {editando && (
        <tr>
          <td colSpan={6} className="pb-3 pt-1 px-2">
            <Card className="border border-primary-200 shadow-none">
              <CardBody className="flex flex-col gap-3 p-3">
                {error && <p className="text-danger text-xs">{error}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input label="Nuevo valor *" labelPlacement="outside" type="number" step="any" value={val} onValueChange={setVal} size="sm" isRequired />
                  <Input label="Fuente *" labelPlacement="outside" placeholder="ej. Tabla 2.A TFG" value={fuente} onValueChange={setFuente} size="sm" isRequired />
                  <Input label="Motivo *" labelPlacement="outside" placeholder="ej. Calibración real" value={motivo} onValueChange={setMotivo} size="sm" isRequired />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" color="primary" isLoading={guardando} onPress={handleSave}>Guardar</Button>
                  <Button size="sm" variant="flat" onPress={() => { setEditando(false); setError(''); }}>Cancelar</Button>
                </div>
              </CardBody>
            </Card>
          </td>
        </tr>
      )}
      {mostrandoHist && hist.length > 0 && (
        <tr>
          <td colSpan={6} className="pb-2 px-2">
            <div className="bg-default-50 rounded-lg p-3 text-xs">
              <p className="font-medium mb-2 text-default-600">Historial</p>
              {hist.map(h => (
                <div key={h.id} className="flex gap-3 border-b border-default-100 py-1 last:border-0">
                  <span className="text-default-400">{fmtFecha(h.fecha_cambio)}</span>
                  <span>{h.valor_anterior} → <strong>{h.valor_nuevo}</strong></span>
                  <span className="text-default-500 truncate">{h.motivo}</span>
                  <span className="text-default-400 truncate">Fuente: {h.fuente_nueva}</span>
                </div>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function TabCoeficientes() {
  const [tarifas, setTarifas] = useState<TarifaProceso[]>([]);
  const [factores, setFactores] = useState<FactorRecargo[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargar = () => Promise.all([listarTarifas(), listarFactores()])
    .then(([t, f]) => { setTarifas(t); setFactores(f); })
    .finally(() => setCargando(false));

  useEffect(() => { void cargar(); }, []);

  if (cargando) return <div className="flex justify-center py-10"><Spinner /></div>;

  return (
    <div className="flex flex-col gap-6">
      {/* Tarifas */}
      <Card className="shadow-none border border-default-200">
        <CardHeader><p className="font-semibold">Tarifas de proceso (€/h)</p></CardHeader>
        <Divider />
        <CardBody className="overflow-x-auto p-0">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b-2 border-default-200 bg-default-50">
                <th className="text-left py-2 px-3 text-xs font-medium text-default-500">Proceso</th>
                <th className="text-right py-2 px-3 text-xs font-medium text-default-500">Tarifa</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-default-500">Fuente</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-default-500">Fecha</th>
                <th className="py-2 px-3" />
              </tr>
            </thead>
            <tbody>
              {tarifas.map(t => <TarifaRow key={t.id} t={t} onSaved={cargar} />)}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {/* Factores */}
      <Card className="shadow-none border border-default-200">
        <CardHeader><p className="font-semibold">Factores de recargo y coeficientes</p></CardHeader>
        <Divider />
        <CardBody className="overflow-x-auto p-0">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b-2 border-default-200 bg-default-50">
                <th className="text-left py-2 px-3 text-xs font-medium text-default-500">Clave</th>
                <th className="text-right py-2 px-3 text-xs font-medium text-default-500">Valor</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-default-500">Descripción</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-default-500">Fuente</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-default-500">Fecha</th>
                <th className="py-2 px-3" />
              </tr>
            </thead>
            <tbody>
              {factores.map(f => <FactorRow key={f.id} f={f} onSaved={cargar} />)}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}

// ── Tab: Materiales ───────────────────────────────────────────────────────────

const RESINA_VACIO = {
  nombre: '', abreviatura: '', densidad_g_cm3: '', difusividad_termica_m2s: '',
  temp_masa_c: '', temp_molde_c: '', temp_expulsion_c: '', precio_kg_eur: '', fuente: '',
};
const ACERO_VACIO = {
  designacion: '', norma: '', precio_kg_eur: '', densidad_g_cm3: '', uso: '', fuente: '',
};

type ResinaForm = typeof RESINA_VACIO;
type AceroForm  = typeof ACERO_VACIO;

function FormResina({
  inicial, onSave, onCancel,
}: { inicial: ResinaForm; onSave: (d: ResinaForm) => Promise<void>; onCancel: () => void }) {
  const [f, setF] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof ResinaForm) => (v: string) => setF(p => ({ ...p, [k]: v }));

  async function handleSave() {
    if (!f.nombre || !f.abreviatura || !f.fuente) { setError('Nombre, abreviatura y fuente son obligatorios.'); return; }
    setGuardando(true);
    try { await onSave(f); } catch { setError('Error al guardar.'); }
    finally { setGuardando(false); }
  }

  return (
    <Card className="border border-primary-200 shadow-none mb-4">
      <CardBody className="flex flex-col gap-3 p-3">
        {error && <p className="text-danger text-xs">{error}</p>}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3">
          <Input label="Nombre *" labelPlacement="outside" value={f.nombre} onValueChange={set('nombre')} size="sm" isRequired />
          <Input label="Abreviatura *" labelPlacement="outside" value={f.abreviatura} onValueChange={set('abreviatura')} size="sm" isRequired />
          <Input label="Densidad (g/cm³) *" labelPlacement="outside" type="number" min={0} step={0.01} value={f.densidad_g_cm3} onValueChange={set('densidad_g_cm3')} size="sm" isRequired />
          <Input label="Difusividad térm. (m²/s) *" labelPlacement="outside" type="number" min={0} step="1e-8" value={f.difusividad_termica_m2s} onValueChange={set('difusividad_termica_m2s')} size="sm" isRequired />
          <Input label="T. masa (°C) *" labelPlacement="outside" type="number" value={f.temp_masa_c} onValueChange={set('temp_masa_c')} size="sm" isRequired />
          <Input label="T. molde (°C) *" labelPlacement="outside" type="number" value={f.temp_molde_c} onValueChange={set('temp_molde_c')} size="sm" isRequired />
          <Input label="T. expulsión (°C) *" labelPlacement="outside" type="number" value={f.temp_expulsion_c} onValueChange={set('temp_expulsion_c')} size="sm" isRequired />
          <Input label="Precio (€/kg) *" labelPlacement="outside" type="number" min={0} value={f.precio_kg_eur} onValueChange={set('precio_kg_eur')} size="sm" isRequired />
          <Input label="Fuente *" labelPlacement="outside" placeholder="ej. UNE-EN ISO 1043-1" value={f.fuente} onValueChange={set('fuente')} size="sm" isRequired />
        </div>
        <div className="flex gap-2">
          <Button size="sm" color="primary" isLoading={guardando} onPress={handleSave}>Guardar</Button>
          <Button size="sm" variant="flat" onPress={onCancel}>Cancelar</Button>
        </div>
      </CardBody>
    </Card>
  );
}

function FormAcero({
  inicial, onSave, onCancel,
}: { inicial: AceroForm; onSave: (d: AceroForm) => Promise<void>; onCancel: () => void }) {
  const [f, setF] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof AceroForm) => (v: string) => setF(p => ({ ...p, [k]: v }));

  async function handleSave() {
    if (!f.designacion || !f.fuente) { setError('Designación y fuente son obligatorios.'); return; }
    setGuardando(true);
    try { await onSave(f); } catch { setError('Error al guardar.'); }
    finally { setGuardando(false); }
  }

  return (
    <Card className="border border-primary-200 shadow-none mb-4">
      <CardBody className="flex flex-col gap-3 p-3">
        {error && <p className="text-danger text-xs">{error}</p>}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3">
          <Input label="Designación *" labelPlacement="outside" value={f.designacion} onValueChange={set('designacion')} size="sm" isRequired />
          <Input label="Norma" labelPlacement="outside" placeholder="ej. DIN 1.2312" value={f.norma} onValueChange={set('norma')} size="sm" />
          <Input label="Precio (€/kg) *" labelPlacement="outside" type="number" min={0} value={f.precio_kg_eur} onValueChange={set('precio_kg_eur')} size="sm" isRequired />
          <Input label="Densidad (g/cm³) *" labelPlacement="outside" type="number" min={0} step={0.01} value={f.densidad_g_cm3} onValueChange={set('densidad_g_cm3')} size="sm" isRequired />
          <Input label="Uso / descripción" labelPlacement="outside" value={f.uso} onValueChange={set('uso')} size="sm" />
          <Input label="Fuente *" labelPlacement="outside" value={f.fuente} onValueChange={set('fuente')} size="sm" isRequired />
        </div>
        <div className="flex gap-2">
          <Button size="sm" color="primary" isLoading={guardando} onPress={handleSave}>Guardar</Button>
          <Button size="sm" variant="flat" onPress={onCancel}>Cancelar</Button>
        </div>
      </CardBody>
    </Card>
  );
}

function TabMateriales() {
  const [resinas, setResinas] = useState<MaterialResina[]>([]);
  const [aceros, setAceros]   = useState<MaterialAcero[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modoResina, setModoResina] = useState<null | 'nuevo' | number>(null);
  const [modoAcero,  setModoAcero]  = useState<null | 'nuevo' | number>(null);

  const cargar = () => Promise.all([listarResinas(), listarAceros()])
    .then(([r, a]) => { setResinas(r); setAceros(a); })
    .finally(() => setCargando(false));

  useEffect(() => { void cargar(); }, []);

  async function saveResina(id: null | number, f: ResinaForm) {
    const d = {
      nombre: f.nombre, abreviatura: f.abreviatura,
      densidad_g_cm3: Number(f.densidad_g_cm3),
      difusividad_termica_m2s: Number(f.difusividad_termica_m2s),
      temp_masa_c: Number(f.temp_masa_c), temp_molde_c: Number(f.temp_molde_c),
      temp_expulsion_c: Number(f.temp_expulsion_c),
      precio_kg_eur: Number(f.precio_kg_eur), fuente: f.fuente,
    };
    if (id) await actualizarResina(id, d); else await crearResina(d);
    setModoResina(null);
    await cargar();
  }

  async function saveAcero(id: null | number, f: AceroForm) {
    const d = {
      designacion: f.designacion, norma: f.norma,
      precio_kg_eur: Number(f.precio_kg_eur),
      densidad_g_cm3: Number(f.densidad_g_cm3),
      uso: f.uso, fuente: f.fuente,
    };
    if (id) await actualizarAcero(id, d); else await crearAcero(d);
    setModoAcero(null);
    await cargar();
  }

  async function delResina(id: number) {
    if (!confirm('¿Eliminar esta resina?')) return;
    await eliminarResina(id); await cargar();
  }

  async function delAcero(id: number) {
    if (!confirm('¿Eliminar este acero?')) return;
    await eliminarAcero(id); await cargar();
  }

  if (cargando) return <div className="flex justify-center py-10"><Spinner /></div>;

  return (
    <div className="flex flex-col gap-6">
      {/* Resinas */}
      <Card className="shadow-none border border-default-200">
        <CardHeader className="flex justify-between">
          <p className="font-semibold">Materiales de resina</p>
          <Button size="sm" color="primary" onPress={() => setModoResina('nuevo')}>+ Añadir</Button>
        </CardHeader>
        <Divider />
        <CardBody>
          {modoResina === 'nuevo' && (
            <FormResina inicial={{ ...RESINA_VACIO }} onSave={f => saveResina(null, f)} onCancel={() => setModoResina(null)} />
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead>
                <tr className="border-b-2 border-default-200 bg-default-50">
                  {['Nombre', 'Abrv.', 'ρ (g/cm³)', 'α (m²/s)', 'T.masa', 'T.molde', 'T.exp.', '€/kg', 'Fuente', ''].map(h => (
                    <th key={h} className="text-left py-2 px-2 text-xs font-medium text-default-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resinas.map(r => (
                  <Fragment key={r.id}>
                    <tr className="border-b border-default-100 hover:bg-default-50">
                      <td className="py-2 px-2 text-sm">{r.nombre}</td>
                      <td className="py-2 px-2 text-sm font-mono">{r.abreviatura}</td>
                      <td className="py-2 px-2 text-sm">{r.densidad_g_cm3}</td>
                      <td className="py-2 px-2 text-xs font-mono">{r.difusividad_termica_m2s.toExponential(2)}</td>
                      <td className="py-2 px-2 text-sm">{r.temp_masa_c}°C</td>
                      <td className="py-2 px-2 text-sm">{r.temp_molde_c}°C</td>
                      <td className="py-2 px-2 text-sm">{r.temp_expulsion_c}°C</td>
                      <td className="py-2 px-2 text-sm">{r.precio_kg_eur.toFixed(2)}</td>
                      <td className="py-2 px-2 text-xs text-default-500 truncate max-w-[100px]">{r.fuente}</td>
                      <td className="py-2 px-2 flex gap-1">
                        <Button size="sm" variant="flat" color="primary" onPress={() => setModoResina(r.id)}>Ed.</Button>
                        <Button size="sm" variant="flat" color="danger" onPress={() => delResina(r.id)}>×</Button>
                      </td>
                    </tr>
                    {modoResina === r.id && (
                      <tr>
                        <td colSpan={10} className="px-2 pb-3">
                          <FormResina
                            inicial={{
                              nombre: r.nombre, abreviatura: r.abreviatura,
                              densidad_g_cm3: String(r.densidad_g_cm3),
                              difusividad_termica_m2s: String(r.difusividad_termica_m2s),
                              temp_masa_c: String(r.temp_masa_c), temp_molde_c: String(r.temp_molde_c),
                              temp_expulsion_c: String(r.temp_expulsion_c),
                              precio_kg_eur: String(r.precio_kg_eur), fuente: r.fuente,
                            }}
                            onSave={f => saveResina(r.id, f)}
                            onCancel={() => setModoResina(null)}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {/* Aceros */}
      <Card className="shadow-none border border-default-200">
        <CardHeader className="flex justify-between">
          <p className="font-semibold">Materiales de acero</p>
          <Button size="sm" color="primary" onPress={() => setModoAcero('nuevo')}>+ Añadir</Button>
        </CardHeader>
        <Divider />
        <CardBody>
          {modoAcero === 'nuevo' && (
            <FormAcero inicial={{ ...ACERO_VACIO }} onSave={f => saveAcero(null, f)} onCancel={() => setModoAcero(null)} />
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b-2 border-default-200 bg-default-50">
                  {['Designación', 'Norma', '€/kg', 'ρ (g/cm³)', 'Uso', 'Fuente', ''].map(h => (
                    <th key={h} className="text-left py-2 px-2 text-xs font-medium text-default-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {aceros.map(a => (
                  <Fragment key={a.id}>
                    <tr className="border-b border-default-100 hover:bg-default-50">
                      <td className="py-2 px-2 text-sm font-medium">{a.designacion}</td>
                      <td className="py-2 px-2 text-xs font-mono">{a.norma || '—'}</td>
                      <td className="py-2 px-2 text-sm">{a.precio_kg_eur.toFixed(2)}</td>
                      <td className="py-2 px-2 text-sm">{a.densidad_g_cm3}</td>
                      <td className="py-2 px-2 text-xs text-default-500 truncate max-w-[140px]">{a.uso || '—'}</td>
                      <td className="py-2 px-2 text-xs text-default-500 truncate max-w-[100px]">{a.fuente}</td>
                      <td className="py-2 px-2 flex gap-1">
                        <Button size="sm" variant="flat" color="primary" onPress={() => setModoAcero(a.id)}>Ed.</Button>
                        <Button size="sm" variant="flat" color="danger" onPress={() => delAcero(a.id)}>×</Button>
                      </td>
                    </tr>
                    {modoAcero === a.id && (
                      <tr>
                        <td colSpan={7} className="px-2 pb-3">
                          <FormAcero
                            inicial={{
                              designacion: a.designacion, norma: a.norma ?? '',
                              precio_kg_eur: String(a.precio_kg_eur),
                              densidad_g_cm3: String(a.densidad_g_cm3),
                              uso: a.uso ?? '', fuente: a.fuente,
                            }}
                            onSave={f => saveAcero(a.id, f)}
                            onCancel={() => setModoAcero(null)}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

// ── Tab: Calibración ──────────────────────────────────────────────────────────

function errorColor(pct: number) {
  const a = Math.abs(pct);
  if (a <= 10) return 'text-success-600';
  if (a <= 25) return 'text-warning-600';
  return 'text-danger';
}

function TabCalibracion() {
  const [presupuestos, setPresupuestos] = useState<PresupuestoResumen[]>([]);
  const [selId, setSelId] = useState('');
  const [estimMolde, setEstimMolde] = useState('');
  const [estimPieza, setEstimPieza] = useState('');
  const [realMolde, setRealMolde]   = useState('');
  const [realPieza, setRealPieza]   = useState('');
  const [taller, setTaller] = useState('');
  const [comparado, setComparado] = useState(false);

  useEffect(() => {
    listarPresupuestos().then(setPresupuestos);
  }, []);

  function onSelectPresupuesto(id: string) {
    setSelId(id);
    const p = presupuestos.find(x => String(x.id) === id);
    if (p) {
      setEstimMolde(String(p.coste_molde_eur));
      setEstimPieza(String(p.coste_pieza_eur));
    }
    setComparado(false);
  }

  const eMolde = Number(estimMolde);
  const ePieza = Number(estimPieza);
  const rMolde = Number(realMolde);
  const rPieza = Number(realPieza);

  const errMolde = rMolde > 0 ? (eMolde - rMolde) / rMolde * 100 : null;
  const errPieza = rPieza > 0 ? (ePieza - rPieza) / rPieza * 100 : null;

  function canCompare() {
    return eMolde > 0 && ePieza > 0 && rMolde > 0 && rPieza > 0;
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <p className="text-sm text-default-600">
        Compara la estimación del modelo con los costes reales de un presupuesto de taller.
        Documenta el error relativo para justificar la fiabilidad en la memoria.
      </p>

      <Card className="shadow-none border border-default-200">
        <CardBody className="flex flex-col gap-4 p-4">
          <Select
            label="Presupuesto existente (opcional)"
            labelPlacement="outside"
            placeholder="Selecciona para autorellenar estimados..."
            selectedKeys={selId ? [selId] : []}
            onSelectionChange={(keys) => {
              const v = [...(keys as Set<string>)][0];
              if (v) onSelectPresupuesto(v);
            }}
          >
            {presupuestos.map(p => (
              <SelectItem key={String(p.id)}>
                {p.pieza_nombre} — {eur(p.coste_molde_eur)}
              </SelectItem>
            ))}
          </Select>

          <Divider />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-4">
            <div>
              <p className="text-xs font-medium text-default-500 mb-2 uppercase">Valores estimados por el modelo</p>
              <div className="flex flex-col gap-3">
                <Input label="Coste molde estimado" labelPlacement="outside"
                  type="number" min={0} value={estimMolde} onValueChange={setEstimMolde}
                  endContent={<span className="text-default-400 text-sm shrink-0">€</span>} />
                <Input label="Coste pieza estimada" labelPlacement="outside"
                  type="number" min={0} value={estimPieza} onValueChange={setEstimPieza}
                  endContent={<span className="text-default-400 text-sm shrink-0">€/pza</span>} />
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-default-500 mb-2 uppercase">Costes reales del taller</p>
              <div className="flex flex-col gap-3">
                <Input label="Coste molde real" labelPlacement="outside"
                  type="number" min={0} value={realMolde} onValueChange={v => { setRealMolde(v); setComparado(false); }}
                  endContent={<span className="text-default-400 text-sm shrink-0">€</span>} isRequired />
                <Input label="Coste pieza real" labelPlacement="outside"
                  type="number" min={0} value={realPieza} onValueChange={v => { setRealPieza(v); setComparado(false); }}
                  endContent={<span className="text-default-400 text-sm shrink-0">€/pza</span>} isRequired />
              </div>
            </div>
          </div>

          <Input label="Taller / referencia (opcional)" labelPlacement="outside"
            placeholder="ej. Talleres Pérez — presupuesto 2024-02"
            value={taller} onValueChange={setTaller} />

          <Button color="primary" isDisabled={!canCompare()} onPress={() => setComparado(true)}>
            Comparar
          </Button>
        </CardBody>
      </Card>

      {comparado && errMolde !== null && errPieza !== null && (
        <Card className="shadow-none border border-default-200">
          <CardHeader>
            <div>
              <p className="font-semibold">Resultado de calibración</p>
              {taller && <p className="text-xs text-default-500">{taller}</p>}
            </div>
          </CardHeader>
          <Divider />
          <CardBody className="p-3 sm:p-4">
            <div className="overflow-x-auto -mx-1 px-1 mb-4">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b-2 border-default-200">
                    <th className="text-left py-2 pr-4 text-xs text-default-500 font-medium">Concepto</th>
                    <th className="text-right py-2 pr-4 text-xs text-default-500 font-medium">Estimado</th>
                    <th className="text-right py-2 pr-4 text-xs text-default-500 font-medium">Real</th>
                    <th className="text-right py-2 text-xs text-default-500 font-medium">Error relativo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-default-100">
                    <td className="py-2 pr-4 font-medium">Coste del molde</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{eur(eMolde)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{eur(rMolde)}</td>
                    <td className={`py-2 text-right font-semibold tabular-nums ${errorColor(errMolde)}`}>
                      {errMolde > 0 ? '+' : ''}{errMolde.toFixed(1)} %
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-medium">Coste por pieza</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{eur(ePieza)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{eur(rPieza)}</td>
                    <td className={`py-2 text-right font-semibold tabular-nums ${errorColor(errPieza)}`}>
                      {errPieza > 0 ? '+' : ''}{errPieza.toFixed(1)} %
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Chip size="sm" color={Math.abs(errMolde) <= 10 ? 'success' : Math.abs(errMolde) <= 25 ? 'warning' : 'danger'}>
                Molde: {Math.abs(errMolde) <= 10 ? 'Error < 10%' : Math.abs(errMolde) <= 25 ? 'Error < 25%' : 'Error > 25%'}
              </Chip>
              <Chip size="sm" color={Math.abs(errPieza) <= 10 ? 'success' : Math.abs(errPieza) <= 25 ? 'warning' : 'danger'}>
                Pieza: {Math.abs(errPieza) <= 10 ? 'Error < 10%' : Math.abs(errPieza) <= 25 ? 'Error < 25%' : 'Error > 25%'}
              </Chip>
            </div>
            <p className="text-xs text-default-500 mt-3">
              Error {'>'} 0 → modelo sobreestima · Error {'<'} 0 → modelo subestima.
              Un error {'<'} ±20 % es aceptable para estimación paramétrica en fase de diseño conceptual (VDI 2067).
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

// ── Tab: Sensibilidad ─────────────────────────────────────────────────────────

function TabSensibilidad() {
  const esMovil = useEsMovil();
  const [presupuestos, setPresupuestos] = useState<PresupuestoResumen[]>([]);
  const [selId, setSelId] = useState('');
  const [resultado, setResultado] = useState<ResultadoSensibilidad | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { listarPresupuestos().then(setPresupuestos); }, []);

  async function analizar() {
    if (!selId) return;
    setCargando(true); setError(''); setResultado(null);
    try {
      const r = await ejecutarSensibilidad(Number(selId));
      setResultado(r);
    } catch {
      setError('Error al ejecutar el análisis. Comprueba que el presupuesto tiene datos completos.');
    } finally {
      setCargando(false);
    }
  }

  // En móvil el eje Y dispone de menos ancho: recortamos la etiqueta
  const etiqueta = (clave: string) => {
    const l = LABELS_FACTOR[clave] ?? clave;
    return esMovil && l.length > 22 ? `${l.slice(0, 21)}…` : l;
  };

  const chartData = resultado
    ? resultado.resultados.slice(0, 16).map(r => ({
        label: etiqueta(r.clave),
        tipo: r.tipo,
        mas20: +r.delta_mas_pct.toFixed(2),
        menos20: +r.delta_menos_pct.toFixed(2),
      }))
    : [];

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-default-600">
        Muestra cómo varía el coste total del molde al cambiar ±20 % cada coeficiente principal,
        manteniendo constantes las horas de proceso. Identifica los parámetros dominantes.
      </p>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="w-full sm:w-72">
          <Select
            label="Presupuesto a analizar"
            labelPlacement="outside"
            placeholder="Selecciona un presupuesto..."
            selectedKeys={selId ? [selId] : []}
            onSelectionChange={(keys) => {
              const v = [...(keys as Set<string>)][0];
              if (v) { setSelId(v); setResultado(null); }
            }}
          >
            {presupuestos.map(p => (
              <SelectItem key={String(p.id)}>
                {p.pieza_nombre} — {eur(p.coste_molde_eur)}
              </SelectItem>
            ))}
          </Select>
        </div>
        <Button
          color="primary"
          className="w-full sm:w-auto shrink-0"
          isLoading={cargando}
          isDisabled={!selId || cargando}
          onPress={analizar}
        >
          Analizar sensibilidad
        </Button>
      </div>

      {error && <p className="text-danger text-sm">{error}</p>}

      {resultado && (
        <Card className="shadow-none border border-default-200">
          <CardHeader>
            <div>
              <p className="font-semibold">Diagrama de tornado — Impacto ±20 % en C_molde_total</p>
              <p className="text-xs text-default-500">
                Base: {eur(resultado.c_molde_base)} · Ordenado por impacto del +20 %
              </p>
            </div>
          </CardHeader>
          <Divider />
          <CardBody className="p-3 sm:p-4">
            <ResponsiveContainer
              width="100%"
              height={chartData.length * (esMovil ? 42 : 34) + 60}
            >
              <BarChart
                layout="vertical"
                data={chartData}
                margin={{ top: 5, right: esMovil ? 28 : 50, left: esMovil ? 108 : 185, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: esMovil ? 9 : 12 }}
                  tickFormatter={(v: number) => `${v > 0 ? '+' : ''}${v.toFixed(esMovil ? 0 : 1)} %`}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tick={{ fontSize: esMovil ? 9 : 11 }}
                  width={esMovil ? 104 : 180}
                />
                <Tooltip
                  formatter={(v, name) => {
                    const n = Number(v);
                    return [`${n > 0 ? '+' : ''}${n.toFixed(2)} %`, name];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: esMovil ? 11 : 13 }} />
                <ReferenceLine x={0} stroke="#9ca3af" strokeWidth={1.5} />
                <Bar dataKey="mas20"   name="+20 % coef." fill="#3b82f6" radius={[0, 3, 3, 0]} barSize={esMovil ? 9 : 11} />
                <Bar dataKey="menos20" name="−20 % coef." fill="#f87171" radius={[3, 0, 0, 3]} barSize={esMovil ? 9 : 11} />
              </BarChart>
            </ResponsiveContainer>

            <Divider className="my-4" />
            <p className="text-xs font-medium text-default-600 mb-2">Tabla de resultados</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[500px]">
                <thead>
                  <tr className="border-b-2 border-default-200">
                    <th className="text-left py-1.5 pr-3 font-medium text-default-500">Coeficiente</th>
                    <th className="text-center py-1.5 pr-3 font-medium text-default-500">Tipo</th>
                    <th className="text-right py-1.5 pr-3 font-medium text-default-500">+20 %</th>
                    <th className="text-right py-1.5 font-medium text-default-500">−20 %</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.resultados.map((r, i) => (
                    <tr key={i} className="border-b border-default-100 hover:bg-default-50">
                      <td className="py-1.5 pr-3 font-mono">{r.clave}</td>
                      <td className="py-1.5 pr-3 text-center">
                        <Chip size="sm" variant="flat" color={r.tipo === 'factor' ? 'primary' : 'secondary'}>
                          {r.tipo}
                        </Chip>
                      </td>
                      <td className={`py-1.5 pr-3 text-right tabular-nums font-medium ${r.delta_mas_pct > 0 ? 'text-blue-600' : 'text-red-500'}`}>
                        {r.delta_mas_pct > 0 ? '+' : ''}{r.delta_mas_pct.toFixed(2)} %
                      </td>
                      <td className={`py-1.5 text-right tabular-nums font-medium ${r.delta_menos_pct < 0 ? 'text-red-500' : 'text-blue-600'}`}>
                        {r.delta_menos_pct > 0 ? '+' : ''}{r.delta_menos_pct.toFixed(2)} %
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────

export default function Administracion() {
  const [tab, setTab] = useState('coeficientes');

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-5 sm:mb-6">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold">Administración</h1>
          <p className="text-sm text-default-500">
            Gestión de coeficientes, materiales, calibración y análisis del modelo
          </p>
        </div>
        <Button
          as="a"
          href="/api/admin/exportar-csv"
          target="_blank"
          variant="flat"
          color="default"
          size="sm"
          className="self-start shrink-0"
        >
          Exportar CSV
        </Button>
      </div>

      <Tabs
        selectedKey={tab}
        onSelectionChange={(k) => setTab(String(k))}
        color="primary"
        variant="underlined"
        classNames={{
          base: 'w-full',
          tabList: 'w-full border-b border-default-100 overflow-x-auto scrollbar-hide',
          tab: 'shrink-0',
          cursor: 'w-full bg-primary',
          tabContent: 'group-data-[selected=true]:text-primary font-medium text-sm sm:text-base',
        }}
      >
        <Tab key="coeficientes" title="Coeficientes">
          <div className="pt-4"><TabCoeficientes /></div>
        </Tab>
        <Tab key="materiales" title="Materiales">
          <div className="pt-4"><TabMateriales /></div>
        </Tab>
        <Tab key="calibracion" title="Calibración">
          <div className="pt-4"><TabCalibracion /></div>
        </Tab>
        <Tab key="sensibilidad" title="Sensibilidad">
          <div className="pt-4"><TabSensibilidad /></div>
        </Tab>
      </Tabs>
    </div>
  );
}
