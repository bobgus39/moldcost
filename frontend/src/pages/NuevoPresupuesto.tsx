import { useEffect, useRef, useState } from 'react';
import {
  Accordion, AccordionItem,
  Button, Card, CardBody,
  Divider, Input, Select, SelectItem,
  Spinner, Switch, Tab, Tabs,
} from '@heroui/react';
import api from '../services/api';
import { calcularCompleto, guardarCalculo } from '../services/presupuestos.service';
import GraficoDesgloseMolde from '../components/GraficoDesgloseMolde';
import GraficoAmortizacion from '../components/GraficoAmortizacion';
import { exportarPDF } from '../utils/exportarPDF';
import type { MaterialAcero, MaterialResina } from '../types/material.types';
import type { DesgloseMolde, DesglosePieza, ResultadoCompleto } from '../types/presupuesto.types';

// ── Opciones de los selectores ───────────────────────────────────────────────

const SPI_OPTIONS = [
  { key: 'A1', label: 'A1 — Espejo diamante (Ra ≤ 0,012 µm)' },
  { key: 'A2', label: 'A2 — Espejo fino (Ra ≤ 0,025 µm)' },
  { key: 'A3', label: 'A3 — Espejo estándar (Ra ≤ 0,050 µm)' },
  { key: 'B1', label: 'B1 — Semilustrado fino (papel P600)' },
  { key: 'B2', label: 'B2 — Semilustrado (papel P400)' },
  { key: 'B3', label: 'B3 — Semilustrado grueso (papel P320)' },
  { key: 'C1', label: 'C1 — Mate fino (granallado F-0)' },
  { key: 'C2', label: 'C2 — Mate estándar (granallado)' },
  { key: 'C3', label: 'C3 — Mate grueso (granallado)' },
  { key: 'D1', label: 'D1 — Texturizado ligero' },
  { key: 'D2', label: 'D2 — Texturizado medio' },
  { key: 'D3', label: 'D3 — Texturizado profundo' },
];

const TOLERANCIA_OPTIONS = [
  { key: 'normal',    label: 'Normal (ISO IT10–IT14)' },
  { key: 'fina',      label: 'Fina  ±0,025 mm  (+25 % mec.)' },
  { key: 'muy_fina',  label: 'Muy fina  ±0,001 mm  (+45 % mec.)' },
];

const MODO_OPTIONS = [
  { key: 'parametrico', label: 'Paramétrico — estimación automática (B-D)' },
  { key: 'experto',     label: 'Experto — introduzco las horas por proceso' },
];

const TONELAJE_OPTIONS = [
  { key: '60',  label: 'Pequeña < 100 t  (~60 €/h)' },
  { key: '90',  label: 'Mediana 100–250 t  (~90 €/h)' },
  { key: '120', label: 'Grande  250–500 t  (~120 €/h)' },
  { key: '150', label: 'Muy grande > 500 t  (~150 €/h)' },
];

const PROCESOS = [
  { key: 'diseno',                  label: 'Diseño CAD/CAM' },
  { key: 'fresado',                 label: 'Fresado CNC' },
  { key: 'torneado',                label: 'Torneado CNC' },
  { key: 'taladrado_refrigeracion', label: 'Taladrado prof. (refrigeración)' },
  { key: 'edm_penetracion',         label: 'EDM penetración' },
  { key: 'edm_hilo',                label: 'EDM hilo (WEDM)' },
  { key: 'rectificado',             label: 'Rectificado' },
  { key: 'pulido',                  label: 'Pulido manual' },
  { key: 'montaje',                 label: 'Montaje y ajuste' },
  { key: 'pruebas',                 label: 'Pruebas de inyección' },
] as const;

type ProcKey = typeof PROCESOS[number]['key'];

// ── Estado del formulario ────────────────────────────────────────────────────

interface FormState {
  // Pieza
  nombre_pieza: string;
  masa_pieza_g: string;
  espesor_max_mm: string;
  volumen_cm3: string;
  masa_colada_g: string;
  bbox_x_mm: string;
  bbox_y_mm: string;
  bbox_z_mm: string;
  material_resina_id: string;
  acabado_spi: string;
  tolerancia: string;
  // Molde
  material_acero_id: string;
  n_cavidades: string;
  complejidad: number;
  n_correderas: string;
  canal_caliente: boolean;
  modo_horas: string;
  horas_experto: Record<ProcKey, string>;
  // Producción
  margen_pct: string;
  N_total_piezas: string;
  tarifa_maquina_eur_h: string;
  t_inyeccion_s: string;
  t_apertura_s: string;
  operarios_por_maquina: string;
  tarifa_mano_obra_eur_h: string;
  merma_decimal: string;
}

const HORAS_VACIAS: Record<ProcKey, string> = {
  diseno: '', fresado: '', torneado: '', taladrado_refrigeracion: '',
  edm_penetracion: '', edm_hilo: '', rectificado: '', pulido: '',
  montaje: '', pruebas: '',
};

const FORM_INICIAL: FormState = {
  nombre_pieza: '',
  masa_pieza_g: '', espesor_max_mm: '', volumen_cm3: '', masa_colada_g: '0',
  bbox_x_mm: '', bbox_y_mm: '', bbox_z_mm: '',
  material_resina_id: '', acabado_spi: 'B2', tolerancia: 'normal',
  material_acero_id: '', n_cavidades: '1', complejidad: 5,
  n_correderas: '0', canal_caliente: false, modo_horas: 'parametrico',
  horas_experto: HORAS_VACIAS,
  margen_pct: '15', N_total_piezas: '100000', tarifa_maquina_eur_h: '90',
  t_inyeccion_s: '3', t_apertura_s: '6', operarios_por_maquina: '0.5',
  tarifa_mano_obra_eur_h: '18', merma_decimal: '0.05',
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function eur(n: number, decimales = 2) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: decimales,
  }).format(n);
}

function buildPayload(f: FormState): Record<string, unknown> {
  const base: Record<string, unknown> = {
    bbox_x_mm:              Number(f.bbox_x_mm),
    bbox_y_mm:              Number(f.bbox_y_mm),
    bbox_z_mm:              Number(f.bbox_z_mm),
    material_acero_id:      Number(f.material_acero_id),
    n_cavidades:            Number(f.n_cavidades),
    complejidad:            f.complejidad,
    n_correderas:           Number(f.n_correderas),
    canal_caliente:         f.canal_caliente,
    modo_horas:             f.modo_horas,
    acabado_spi:            f.acabado_spi,
    tolerancia:             f.tolerancia,
    margen_pct:             Number(f.margen_pct),
    masa_pieza_g:           Number(f.masa_pieza_g),
    masa_colada_g:          Number(f.masa_colada_g),
    espesor_max_mm:         Number(f.espesor_max_mm),
    material_resina_id:     Number(f.material_resina_id),
    N_total_piezas:         Number(f.N_total_piezas),
    tarifa_maquina_eur_h:   Number(f.tarifa_maquina_eur_h),
    t_inyeccion_s:          Number(f.t_inyeccion_s),
    t_apertura_s:           Number(f.t_apertura_s),
    operarios_por_maquina:  Number(f.operarios_por_maquina),
    tarifa_mano_obra_eur_h: Number(f.tarifa_mano_obra_eur_h),
    merma_decimal:          Number(f.merma_decimal),
  };
  if (f.modo_horas === 'experto') {
    const horas: Record<string, number> = {};
    for (const p of PROCESOS) horas[p.key] = Number(f.horas_experto[p.key]) || 0;
    base.horas_experto = horas;
  }
  return base;
}

function validar(f: FormState): string | null {
  const positivo = (v: string, label: string) => {
    if (!v || isNaN(Number(v)) || Number(v) <= 0) return `"${label}" debe ser un número > 0`;
    return null;
  };
  return (
    positivo(f.masa_pieza_g,  'Masa pieza') ||
    positivo(f.espesor_max_mm,'Espesor máximo') ||
    positivo(f.bbox_x_mm,     'Bbox X') ||
    positivo(f.bbox_y_mm,     'Bbox Y') ||
    positivo(f.bbox_z_mm,     'Bbox Z') ||
    (!f.material_resina_id ? 'Selecciona un material de resina' : null) ||
    (!f.material_acero_id  ? 'Selecciona un acero para el molde' : null) ||
    positivo(f.n_cavidades,   'Nº cavidades') ||
    positivo(f.N_total_piezas,'Volumen de producción') ||
    null
  );
}

// ── Sub-componentes de resultados ────────────────────────────────────────────

function KpiCard({ titulo, valor, sub, color }: {
  titulo: string; valor: string; sub: string;
  color: 'text-primary' | 'text-success' | 'text-warning-600';
}) {
  return (
    <Card className="border border-default-200 shadow-none">
      <CardBody className="gap-1 p-4">
        <p className="text-xs text-default-500 uppercase tracking-wide font-medium">{titulo}</p>
        <p className={`text-2xl font-bold leading-tight ${color}`}>{valor}</p>
        <p className="text-xs text-default-400">{sub}</p>
      </CardBody>
    </Card>
  );
}

function FilaMolde({ label, horas, importe, bold }: {
  label: string; horas?: number | null; importe: number; bold?: boolean;
}) {
  return (
    <tr className={`border-b border-default-100 ${bold ? 'bg-default-50' : ''}`}>
      <td className={`py-1.5 pr-3 text-sm ${bold ? 'font-semibold' : ''}`}>{label}</td>
      <td className="py-1.5 pr-3 text-sm text-right text-default-400 tabular-nums">
        {horas != null ? `${horas} h` : '—'}
      </td>
      <td className={`py-1.5 text-sm text-right tabular-nums ${bold ? 'font-semibold' : ''}`}>
        {eur(importe)}
      </td>
    </tr>
  );
}

function TablaMolde({ d }: { d: DesgloseMolde }) {
  const h = d.horas;
  const m = d.c_mecanizado;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[380px] text-sm">
        <thead>
          <tr className="border-b-2 border-default-200">
            <th className="text-left text-xs text-default-500 font-medium pb-2 pr-3">Partida</th>
            <th className="text-right text-xs text-default-500 font-medium pb-2 pr-3 w-16">Horas</th>
            <th className="text-right text-xs text-default-500 font-medium pb-2 w-28">Importe</th>
          </tr>
        </thead>
        <tbody>
          <FilaMolde label="Diseño CAD/CAM"               horas={h.diseno}                 importe={d.c_diseno} />
          <FilaMolde label="Material — Portamolde"                                           importe={d.c_material.portamolde} />
          <FilaMolde label="Material — Acero de cavidad"                                     importe={d.c_material.acero_cavidad} />
          <FilaMolde label="Material — Componentes normalizados"                             importe={d.c_material.componentes_normalizados} />
          {d.c_material.canal_caliente > 0 && (
            <FilaMolde label="Material — Canal caliente"                                     importe={d.c_material.canal_caliente} />
          )}
          <FilaMolde label="Fresado CNC"                  horas={h.fresado}                 importe={m.fresado} />
          <FilaMolde label="Torneado CNC"                 horas={h.torneado}                importe={m.torneado} />
          <FilaMolde label="Taladrado profundo (refrig.)" horas={h.taladrado_refrigeracion} importe={m.taladrado_refrigeracion} />
          <FilaMolde label="EDM penetración"              horas={h.edm_penetracion}         importe={m.edm_penetracion} />
          <FilaMolde label="EDM hilo (WEDM)"              horas={h.edm_hilo}                importe={m.edm_hilo} />
          <FilaMolde label="Rectificado"                  horas={h.rectificado}             importe={m.rectificado} />
          {m.recargo_tolerancia > 0 && (
            <FilaMolde label="↳ Recargo tolerancia (mecanizado)"                            importe={m.recargo_tolerancia} />
          )}
          <FilaMolde label="Pulido manual"                horas={h.pulido}                  importe={d.c_acabado.pulido} />
          {d.c_acabado.recargo_tolerancia > 0 && (
            <FilaMolde label="↳ Recargo tolerancia (acabado)"                               importe={d.c_acabado.recargo_tolerancia} />
          )}
          <FilaMolde label="Montaje y ajuste"             horas={h.montaje}                 importe={d.c_montaje} />
          <FilaMolde label="Pruebas de inyección"         horas={h.pruebas}                 importe={d.c_pruebas} />
          <tr><td colSpan={3} className="py-1" /></tr>
          <FilaMolde label="Subtotal molde"                                                  importe={d.c_molde_subtotal} bold />
          <FilaMolde label="Overhead producción"                                             importe={d.overhead_eur} />
          <FilaMolde label="Margen comercial"                                                importe={d.margen_eur} />
          <FilaMolde label="TOTAL MOLDE"                                                     importe={d.c_molde_total} bold />
        </tbody>
      </table>
    </div>
  );
}

function TablaPieza({ d }: { d: DesglosePieza }) {
  const filas: [string, string][] = [
    ['Tiempo de enfriamiento (Kunze)', `${d.t_enfriamiento_s} s`],
    ['Tiempo de ciclo total',          `${d.t_ciclo_s} s`],
    ['Producción estimada',            `${d.piezas_hora} pzas/h`],
  ];
  const costes: [string, number][] = [
    ['C. resina (con merma)',     d.c_resina],
    ['C. máquina inyectora',     d.c_maquina],
    ['C. mano de obra',          d.c_mano_obra],
    ['C. amortización molde',    d.c_amortizacion_molde],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[300px] text-sm">
        <tbody>
          {filas.map(([k, v]) => (
            <tr key={k} className="border-b border-default-100">
              <td className="py-1.5 pr-3 text-default-600">{k}</td>
              <td className="py-1.5 text-right font-mono text-default-700">{v}</td>
            </tr>
          ))}
          <tr><td colSpan={2} className="py-1" /></tr>
          {costes.map(([k, v]) => (
            <tr key={k} className="border-b border-default-100">
              <td className="py-1.5 pr-3 text-default-600">{k}</td>
              <td className="py-1.5 text-right tabular-nums">{eur(v, 4)}</td>
            </tr>
          ))}
          <tr className="bg-default-50">
            <td className="py-2 pr-3 font-semibold">COSTE POR PIEZA</td>
            <td className="py-2 text-right font-semibold tabular-nums">{eur(d.c_pieza_total, 4)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ── Componente principal ─────────────────────────────────────────────────────

export default function NuevoPresupuesto() {
  const [form, setForm] = useState<FormState>(FORM_INICIAL);
  const [tab, setTab] = useState('pieza');
  const [resinas, setResinas] = useState<MaterialResina[]>([]);
  const [aceros, setAceros] = useState<MaterialAcero[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [calculando, setCalculando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoCompleto | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [presupuestoId, setPresupuestoId] = useState<number | null>(null);
  const resultRef        = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([
      api.get<{ ok: boolean; datos: MaterialResina[] }>('/materiales'),
      api.get<{ ok: boolean; datos: MaterialAcero[] }>('/aceros'),
    ]).then(([mr, ma]) => {
      setResinas(mr.data.datos);
      setAceros(ma.data.datos);
      setForm(prev => ({
        ...prev,
        material_resina_id: mr.data.datos[0] ? String(mr.data.datos[0].id) : '',
        material_acero_id:  ma.data.datos[0] ? String(ma.data.datos[0].id) : '',
      }));
    }).finally(() => setCargandoDatos(false));
  }, []);

  const set = (key: keyof Omit<FormState, 'horas_experto'>) =>
    (v: string | boolean | number) => setForm(prev => ({ ...prev, [key]: v }));

  const setHoraExperto = (key: ProcKey) =>
    (v: string) => setForm(prev => ({
      ...prev,
      horas_experto: { ...prev.horas_experto, [key]: v },
    }));

  const selKey = (onSelect: (v: string) => void) =>
    (keys: unknown) => {
      const v = [...(keys as Set<string>)][0];
      if (v) onSelect(v);
    };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validar(form);
    if (err) { setErrorMsg(err); return; }
    setErrorMsg('');
    setPresupuestoId(null);
    setCalculando(true);
    try {
      const datos = await calcularCompleto(buildPayload(form));
      setResultado(datos);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { mensaje?: string } } })
        ?.response?.data?.mensaje;
      setErrorMsg(msg ?? 'Error al calcular. Revisa los datos e inténtalo de nuevo.');
    } finally {
      setCalculando(false);
    }
  }

  async function handleGuardar() {
    if (!resultado) return;
    if (!form.nombre_pieza.trim()) {
      setErrorMsg('Introduce el nombre de la pieza (campo "Nombre" en la pestaña Pieza) para guardar.');
      return;
    }
    setGuardando(true);
    setErrorMsg('');
    try {
      const id = await guardarCalculo({
        nombre_pieza:       form.nombre_pieza.trim(),
        masa_g:             Number(form.masa_pieza_g),
        espesor_max_mm:     Number(form.espesor_max_mm),
        volumen_cm3:        Number(form.volumen_cm3) || 0,
        bbox_x_mm:          Number(form.bbox_x_mm),
        bbox_y_mm:          Number(form.bbox_y_mm),
        bbox_z_mm:          Number(form.bbox_z_mm),
        material_resina_id: Number(form.material_resina_id),
        material_acero_id:  Number(form.material_acero_id),
        acabado_spi:        form.acabado_spi,
        tolerancia:         form.tolerancia,
        n_cavidades:        Number(form.n_cavidades),
        volumen_produccion: Number(form.N_total_piezas),
        margen_pct:         Number(form.margen_pct),
        coste_molde_eur:    resultado.desglose_molde.c_molde_total,
        coste_pieza_eur:    resultado.desglose_pieza.c_pieza_total,
        desglose_json:      resultado,
      });
      setPresupuestoId(id);
    } catch {
      setErrorMsg('Error al guardar el presupuesto. Inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  async function handleExportar() {
    if (!resultado) return;
    setExportando(true);
    setErrorMsg('');
    try {
      await exportarPDF({
        nombrePieza:          form.nombre_pieza.trim() || 'pieza',
        masa_g:               Number(form.masa_pieza_g),
        espesor_max_mm:       Number(form.espesor_max_mm),
        volumen_cm3:          Number(form.volumen_cm3) || 0,
        bbox_x_mm:            Number(form.bbox_x_mm),
        bbox_y_mm:            Number(form.bbox_y_mm),
        bbox_z_mm:            Number(form.bbox_z_mm),
        acabado_spi:          form.acabado_spi,
        tolerancia:           form.tolerancia,
        n_cavidades:          Number(form.n_cavidades),
        canal_caliente:       form.canal_caliente,
        modo_horas:           form.modo_horas,
        complejidad:          form.complejidad,
        N_total_piezas:       Number(form.N_total_piezas),
        margen_pct:           Number(form.margen_pct),
        tarifa_maquina_eur_h: Number(form.tarifa_maquina_eur_h),
        resultado,
      });
      // Guardar en BD si aún no se ha guardado
      if (!presupuestoId && form.nombre_pieza.trim()) {
        await handleGuardar();
      }
    } catch {
      setErrorMsg('Error al generar el PDF. Inténtalo de nuevo.');
    } finally {
      setExportando(false);
    }
  }

  // ── Contenido de cada tab ─────────────────────────────────────────────────

  const contenidoPieza = (
    <div className="flex flex-col gap-6 sm:gap-8 pt-2">
      <Input
        label="Nombre de la pieza"
        labelPlacement="outside"
        placeholder="ej. Tapa inferior PP"
        value={form.nombre_pieza}
        onValueChange={set('nombre_pieza')}
        description="Opcional para calcular; requerido para guardar"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
        <Input
          label="Masa de la pieza"
          labelPlacement="outside"
          placeholder="60"
          endContent={<span className="text-default-400 text-sm shrink-0">g</span>}
          type="number" min={0.001} step={0.1}
          value={form.masa_pieza_g}
          onValueChange={set('masa_pieza_g')}
          isRequired
        />
        <Input
          label="Espesor máximo de pared"
          labelPlacement="outside"
          placeholder="3"
          endContent={<span className="text-default-400 text-sm shrink-0">mm</span>}
          type="number" min={0.1} step={0.1}
          value={form.espesor_max_mm}
          onValueChange={set('espesor_max_mm')}
          isRequired
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 mb-2">
        <Input
          label="Volumen de la pieza"
          labelPlacement="outside"
          placeholder="ej. 20"
          endContent={<span className="text-default-400 text-sm shrink-0">cm³</span>}
          type="number" min={0.001} step={0.001}
          value={form.volumen_cm3}
          onValueChange={set('volumen_cm3')}
        />
        <Input
          label="Masa de colada compartida"
          labelPlacement="outside"
          placeholder="0"
          endContent={<span className="text-default-400 text-sm shrink-0">g</span>}
          type="number" min={0} step={0.1}
          value={form.masa_colada_g}
          onValueChange={set('masa_colada_g')}
        />
      </div>
      <p className="text-xs text-default-400 italic">
        Volumen: informativo, no afecta al cálculo · Colada: 0 si canal caliente
      </p>

      <div>
        <p className="text-sm font-medium text-foreground mb-2">
          Bounding box de la pieza <span className="text-danger">*</span>
        </p>
        <div className="grid grid-cols-3 gap-2 sm:gap-6">
          {(['bbox_x_mm', 'bbox_y_mm', 'bbox_z_mm'] as const).map((k, i) => (
            <Input
              key={k}
              label={['X — ancho', 'Y — fondo', 'Z — altura'][i]}
              classNames={{ label: 'text-xs sm:text-sm whitespace-nowrap' }}
              labelPlacement="outside"
              placeholder={['150', '100', '50'][i]}
              endContent={<span className="text-default-400 text-sm shrink-0">mm</span>}
              type="number" min={0.1}
              value={form[k]}
              onValueChange={set(k)}
              isRequired
            />
          ))}
        </div>
      </div>

      <Select
        label="Material de resina"
        labelPlacement="outside"
        variant="bordered"
        placeholder="Selecciona una resina..."
        selectedKeys={form.material_resina_id ? [form.material_resina_id] : []}
        onSelectionChange={selKey(v => setForm(p => ({ ...p, material_resina_id: v })))}
        isRequired
        isLoading={cargandoDatos}
      >
        {resinas.map(r => (
          <SelectItem
            key={String(r.id)}
            textValue={`${r.abreviatura} — ${r.nombre} (${Number(r.precio_kg_eur).toFixed(2)} €/kg)`}
          >
            {r.abreviatura} — {r.nombre} ({Number(r.precio_kg_eur).toFixed(2)} €/kg, T masa {r.temp_masa_c} °C)
          </SelectItem>
        ))}
      </Select>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
        <Select
          label="Acabado superficial SPI"
          labelPlacement="outside"
          variant="bordered"
          selectedKeys={[form.acabado_spi]}
          onSelectionChange={selKey(v => setForm(p => ({ ...p, acabado_spi: v })))}
          >
          {SPI_OPTIONS.map(o => <SelectItem key={o.key}>{o.label}</SelectItem>)}
        </Select>

        <Select
          label="Tolerancia dimensional"
          labelPlacement="outside"
          variant="bordered"
          selectedKeys={[form.tolerancia]}
          onSelectionChange={selKey(v => setForm(p => ({ ...p, tolerancia: v })))}
          >
          {TOLERANCIA_OPTIONS.map(o => <SelectItem key={o.key}>{o.label}</SelectItem>)}
        </Select>
      </div>
    </div>
  );

  const contenidoMolde = (
    <div className="flex flex-col gap-6 sm:gap-8 pt-2">
      <Select
        label="Acero del molde"
        labelPlacement="outside"
        variant="bordered"
        placeholder="Selecciona un acero..."
        selectedKeys={form.material_acero_id ? [form.material_acero_id] : []}
        onSelectionChange={selKey(v => setForm(p => ({ ...p, material_acero_id: v })))}
        isRequired
        isLoading={cargandoDatos}
      >
        {aceros.map(a => (
          <SelectItem
            key={String(a.id)}
            textValue={`${a.designacion} — ${Number(a.precio_kg_eur).toFixed(2)} €/kg${a.uso ? ` (${a.uso})` : ''}`}
          >
            {a.designacion} — {Number(a.precio_kg_eur).toFixed(2)} €/kg{a.uso ? ` (${a.uso})` : ''}
          </SelectItem>
        ))}
      </Select>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
        <Input
          label="Nº de cavidades"
          labelPlacement="outside"
          placeholder="1"
          type="number" min={1}
          value={form.n_cavidades}
          onValueChange={set('n_cavidades')}
          isRequired
        />
        <Input
          label="Nº de correderas / colapsables"
          labelPlacement="outside"
          placeholder="0"
          type="number" min={0}
          value={form.n_correderas}
          onValueChange={set('n_correderas')}
        />
      </div>

      <div
        className="flex items-center justify-between px-4 py-3 rounded-xl border border-default-200 cursor-pointer"
        onClick={() => setForm(p => ({ ...p, canal_caliente: !p.canal_caliente }))}
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium select-none">Canal caliente</span>
          <span className="text-xs text-default-400 select-none">Elimina la colada · merma residual 0–2 %</span>
        </div>
        <Switch
          isSelected={form.canal_caliente}
          onValueChange={(v) => setForm(p => ({ ...p, canal_caliente: v }))}
          color="primary"
          size="md"
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      <Select
        label="Modo de estimación de horas"
        labelPlacement="outside"
        variant="bordered"
        selectedKeys={[form.modo_horas]}
        onSelectionChange={selKey(v => setForm(p => ({ ...p, modo_horas: v })))}
      >
        {MODO_OPTIONS.map(o => <SelectItem key={o.key}>{o.label}</SelectItem>)}
      </Select>

      {form.modo_horas === 'parametrico' && (
        <div className="rounded-xl border border-default-200 px-4 sm:px-5 py-4">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-foreground">Complejidad geométrica</span>
            <span className={`text-3xl font-bold tabular-nums ${
              form.complejidad <= 3 ? 'text-success'
              : form.complejidad <= 6 ? 'text-warning'
              : 'text-danger'
            }`}>
              {form.complejidad}
              <span className="text-sm font-normal text-default-400"> / 10</span>
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={form.complejidad}
            onChange={(e) => setForm(p => ({ ...p, complejidad: Number(e.target.value) }))}
            className="cmp-slider"
            style={{
              '--cmp-pct': `${((form.complejidad - 1) / 9) * 100}%`,
              '--cmp-color': form.complejidad <= 3 ? '#17c964'
                : form.complejidad <= 6 ? '#f5a524'
                : '#f31260',
            } as React.CSSProperties}
          />
          <div className="flex justify-between text-xs text-default-400 mt-2 px-0.5">
            <span>1 · Simple</span>
            <span>5 · Media</span>
            <span>10 · Compleja</span>
          </div>
          <p className="text-xs text-default-400 mt-4 leading-snug">
            {form.complejidad <= 3
              ? 'Geometría simple: tapa plana, sin nervios ni correderas.'
              : form.complejidad <= 6
                ? 'Complejidad media: nervios moderados, 1–2 correderas o ángulos de desmoldeo.'
                : 'Geometría compleja: textura superficial, insertos metálicos o múltiples correderas.'}
          </p>
        </div>
      )}

      {form.modo_horas === 'experto' && (
        <Accordion variant="bordered">
          <AccordionItem
            key="horas"
            aria-label="Horas por proceso"
            title="Horas reales por proceso"
            subtitle="Introduce las horas conocidas; los campos vacíos se tratan como 0"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3">
              {PROCESOS.map(p => (
                <Input
                  key={p.key}
                  label={p.label}
                  labelPlacement="outside"
                  placeholder="0"
                  endContent={<span className="text-default-400 text-sm shrink-0">h</span>}
                  type="number" min={0} step={0.5}
                  value={form.horas_experto[p.key]}
                  onValueChange={setHoraExperto(p.key)}
                />
              ))}
            </div>
          </AccordionItem>
        </Accordion>
      )}
    </div>
  );

  const contenidoProduccion = (
    <div className="flex flex-col gap-6 sm:gap-8 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
        <Input
          label="Volumen de producción (vida del molde)"
          labelPlacement="outside"
          placeholder="100000"
          endContent={<span className="text-default-400 text-sm shrink-0">pzas</span>}
          type="number" min={1}
          value={form.N_total_piezas}
          onValueChange={set('N_total_piezas')}
          isRequired
        />
        <Input
          label="Margen comercial"
          labelPlacement="outside"
          placeholder="15"
          endContent={<span className="text-default-400 text-sm shrink-0">%</span>}
          type="number" min={0} max={200}
          value={form.margen_pct}
          onValueChange={set('margen_pct')}
          isRequired
        />
      </div>

      <Select
        label="Tonelaje de la inyectora (tarifa máquina)"
        labelPlacement="outside"
        variant="bordered"
        selectedKeys={[form.tarifa_maquina_eur_h]}
        onSelectionChange={selKey(v => setForm(p => ({ ...p, tarifa_maquina_eur_h: v })))}
      >
        {TONELAJE_OPTIONS.map(o => <SelectItem key={o.key}>{o.label}</SelectItem>)}
      </Select>

      <Accordion variant="bordered">
        <AccordionItem
          key="avanzado"
          aria-label="Parámetros avanzados de ciclo"
          title="Parámetros avanzados de ciclo y mano de obra"
          subtitle="Los valores por defecto son razonables para una primera estimación"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3">
            <Input
              label="Tiempo de inyección (llenado + compactación)"
              labelPlacement="outside"
              placeholder="3"
              endContent={<span className="text-default-400 text-sm shrink-0">s</span>}
              type="number" min={0.1} step={0.5}
              value={form.t_inyeccion_s}
              onValueChange={set('t_inyeccion_s')}
            />
            <Input
              label="Tiempo apertura + expulsión + cierre"
              labelPlacement="outside"
              placeholder="6"
              endContent={<span className="text-default-400 text-sm shrink-0">s</span>}
              type="number" min={0.1} step={0.5}
              value={form.t_apertura_s}
              onValueChange={set('t_apertura_s')}
            />
            <Input
              label="Tarifa mano de obra"
              labelPlacement="outside"
              placeholder="18"
              endContent={<span className="text-default-400 text-sm shrink-0">€/h</span>}
              type="number" min={0}
              value={form.tarifa_mano_obra_eur_h}
              onValueChange={set('tarifa_mano_obra_eur_h')}
            />
            <Input
              label="Operarios por máquina"
              labelPlacement="outside"
              placeholder="0.5 (1 op. / 2 máq.)"
              type="number" min={0.1} max={4} step={0.1}
              value={form.operarios_por_maquina}
              onValueChange={set('operarios_por_maquina')}
            />
            <Input
              label="Merma de material (fracción)"
              labelPlacement="outside"
              placeholder="0.05 (= 5 %)"
              type="number" min={0} max={0.5} step={0.01}
              value={form.merma_decimal}
              onValueChange={set('merma_decimal')}
            />
          </div>
        </AccordionItem>
      </Accordion>
    </div>
  );

  // ── Render principal ──────────────────────────────────────────────────────

  return (
    <div className="max-w-3xl mx-auto sm:px-4 py-2 sm:py-6">
      <h1 className="text-xl sm:text-2xl font-bold mb-5 sm:mb-8">Nuevo presupuesto</h1>

      <form onSubmit={handleSubmit} noValidate>
        <Card className="shadow-sm">
          <CardBody className="p-0">
            <Tabs
              selectedKey={tab}
              onSelectionChange={(k) => setTab(String(k))}
              color="primary"
              variant="underlined"
              classNames={{
                base: 'w-full',
                tabList: 'px-3 sm:px-6 pt-3 sm:pt-4 pb-0 gap-3 sm:gap-6 border-b border-default-100 overflow-x-auto scrollbar-hide',
                cursor: 'w-full bg-primary',
                tab: 'max-w-fit px-0 h-11 shrink-0',
                tabContent: 'group-data-[selected=true]:text-primary font-medium text-sm sm:text-base',
                panel: 'px-4 py-6 sm:px-8 sm:py-8',
              }}
            >
              <Tab key="pieza"      title="1 · Pieza">      {contenidoPieza}      </Tab>
              <Tab key="molde"      title="2 · Molde">      {contenidoMolde}      </Tab>
              <Tab key="produccion" title="3 · Producción"> {contenidoProduccion} </Tab>
            </Tabs>
          </CardBody>
        </Card>

        <div className="mt-8 flex flex-col gap-3">
          {errorMsg && (
            <p className="text-danger text-sm px-1">{errorMsg}</p>
          )}
          <Button
            type="submit"
            color="primary"
            size="lg"
            fullWidth
            isLoading={calculando}
            isDisabled={calculando || cargandoDatos}
            className="font-semibold text-base h-12"
          >
            {calculando
              ? 'Calculando...'
              : cargandoDatos
                ? <><Spinner size="sm" className="mr-2" />Cargando materiales...</>
                : 'Calcular presupuesto →'}
          </Button>
        </div>
      </form>

      {/* ── Sección de resultados ─────────────────────────────────────── */}
      {resultado && (
        <div ref={resultRef} className="mt-8 sm:mt-10">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 mb-5">
            <h2 className="text-lg sm:text-xl font-bold sm:flex-1">Resultados del cálculo</h2>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <Button
                size="sm" variant="flat" color="default"
                className="flex-1 sm:flex-none"
                onPress={() => { setResultado(null); setPresupuestoId(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              >
                Nuevo cálculo
              </Button>
              {presupuestoId ? (
                <span className="text-success text-sm font-medium">
                  Guardado #{presupuestoId} ✓
                </span>
              ) : (
                <Button
                  size="sm" variant="flat" color="success"
                  className="flex-1 sm:flex-none"
                  isLoading={guardando}
                  isDisabled={guardando || exportando}
                  onPress={handleGuardar}
                >
                  Guardar presupuesto
                </Button>
              )}
              <Button
                size="sm" color="primary"
                className="flex-1 sm:flex-none"
                isLoading={exportando}
                isDisabled={guardando || exportando}
                onPress={handleExportar}
              >
                Exportar PDF
              </Button>
            </div>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
            <KpiCard
              titulo="Coste total del molde"
              valor={eur(resultado.desglose_molde.c_molde_total)}
              sub={`Subtotal: ${eur(resultado.desglose_molde.c_molde_subtotal)}`}
              color="text-primary"
            />
            <KpiCard
              titulo="Coste por pieza"
              valor={eur(resultado.desglose_pieza.c_pieza_total, 4)}
              sub={`${resultado.desglose_pieza.piezas_hora} pzas/h · T_ciclo ${resultado.desglose_pieza.t_ciclo_s} s`}
              color="text-success"
            />
            <KpiCard
              titulo="Coste total del proyecto"
              valor={eur(Number(form.N_total_piezas) * resultado.desglose_pieza.c_pieza_total)}
              sub={`${Number(form.N_total_piezas).toLocaleString('es-ES')} piezas amortizadas`}
              color="text-warning-600"
            />
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 mb-6">
            <Card className="border border-default-200 shadow-none">
              <CardBody className="p-3 sm:p-4">
                <p className="text-sm font-semibold mb-3">Desglose del coste del molde</p>
                <div>
                  <GraficoDesgloseMolde desglose={resultado.desglose_molde} />
                </div>
              </CardBody>
            </Card>
            <Card className="border border-default-200 shadow-none">
              <CardBody className="p-3 sm:p-4">
                <p className="text-sm font-semibold mb-3">Coste por pieza vs. volumen de producción</p>
                <div>
                  <GraficoAmortizacion
                    desgloseMolde={resultado.desglose_molde}
                    desglosePieza={resultado.desglose_pieza}
                  />
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Desglose detallado */}
          <Accordion
            selectionMode="multiple"
            defaultExpandedKeys={['molde', 'pieza']}
            variant="bordered"
            className="shadow-none"
          >
            <AccordionItem
              key="molde"
              aria-label="Desglose coste del molde"
              title={
                <span className="font-semibold">
                  Desglose coste del molde
                  <span className="ml-2 font-normal text-default-500 text-sm">
                    {eur(resultado.desglose_molde.c_molde_total)}
                  </span>
                </span>
              }
            >
              <TablaMolde d={resultado.desglose_molde} />
            </AccordionItem>

            <AccordionItem
              key="pieza"
              aria-label="Desglose coste por pieza"
              title={
                <span className="font-semibold">
                  Desglose coste por pieza
                  <span className="ml-2 font-normal text-default-500 text-sm">
                    {eur(resultado.desglose_pieza.c_pieza_total, 4)}
                  </span>
                </span>
              }
            >
              <TablaPieza d={resultado.desglose_pieza} />
            </AccordionItem>

            <AccordionItem
              key="snapshot"
              aria-label="Trazabilidad — coeficientes aplicados"
              title="Trazabilidad — coeficientes aplicados"
            >
              <div>
                <p className="text-xs text-default-500 mb-3">
                  Valores vigentes en el momento del cálculo. Inmutables a efectos de defensa académica.
                </p>
                <Divider className="mb-3" />
                <p className="text-xs font-medium text-default-600 mb-2 uppercase">Tarifas (€/h)</p>
                <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-1 text-xs mb-4">
                  {Object.entries(resultado.snapshot.tarifas).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <span className="text-default-500 truncate">{k}</span>
                      <span className="font-mono font-medium shrink-0">{v}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs font-medium text-default-600 mb-2 uppercase">Factores</p>
                <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-1 text-xs">
                  {Object.entries(resultado.snapshot.factores).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <span className="text-default-500 truncate">{k}</span>
                      <span className="font-mono font-medium shrink-0">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </AccordionItem>
          </Accordion>
        </div>
      )}
    </div>
  );
}

