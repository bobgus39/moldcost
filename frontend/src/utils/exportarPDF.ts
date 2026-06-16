import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ResultadoCompleto } from '../types/presupuesto.types';

export interface DatosPDF {
  nombrePieza: string;
  masa_g: number;
  espesor_max_mm: number;
  volumen_cm3: number;
  bbox_x_mm: number;
  bbox_y_mm: number;
  bbox_z_mm: number;
  acabado_spi: string;
  tolerancia: string;
  n_cavidades: number;
  canal_caliente: boolean;
  modo_horas: string;
  complejidad: number;
  N_total_piezas: number;
  margen_pct: number;
  tarifa_maquina_eur_h: number;
  resultado: ResultadoCompleto;
}

function eur(n: number, d = 2) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: d,
  }).format(n);
}

function drawDesgloseChart(
  doc: jsPDF,
  x0: number, y0: number, w: number, h: number,
  dm: {
    c_diseno: number;
    c_material:   { total: number };
    c_mecanizado: { total: number };
    c_acabado:    { total: number; recargo_tolerancia: number };
    c_montaje: number;
    c_pruebas: number;
  },
): void {
  const COLORS: [number, number, number][] = [
    [0, 112, 243], [0, 183, 74], [245, 166, 35],
    [255, 71, 133], [121, 40, 202], [23, 201, 100],
  ];

  const items = [
    { name: 'Diseño CAD/CAM', valor: dm.c_diseno,           color: COLORS[0] },
    { name: 'Material',       valor: dm.c_material.total,    color: COLORS[1] },
    { name: 'Mecanizado',     valor: dm.c_mecanizado.total,  color: COLORS[2] },
    { name: 'Acabado',        valor: dm.c_acabado.total,     color: COLORS[3] },
    { name: 'Montaje',        valor: dm.c_montaje,           color: COLORS[4] },
    { name: 'Pruebas',        valor: dm.c_pruebas,           color: COLORS[5] },
  ].filter(it => it.valor > 0);

  const maxVal = Math.max(...items.map(it => it.valor));
  const labelW  = 36;
  const valueW  = 30;
  const barAreaW = w - labelW - valueW;
  const gap  = 3.5;
  const barH = (h - gap * (items.length - 1)) / items.length;

  for (let i = 0; i < items.length; i++) {
    const { name, valor, color } = items[i];
    const yy = y0 + i * (barH + gap);
    const bw = Math.max(2, barAreaW * (valor / maxVal));
    const midY = yy + barH / 2 + 1.3;

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(55, 65, 81);
    doc.text(name, x0 + labelW - 2, midY, { align: 'right' });

    doc.setFillColor(...color);
    doc.roundedRect(x0 + labelW, yy, bw, barH, 1.2, 1.2, 'F');

    doc.setFontSize(7);
    doc.setTextColor(80, 80, 80);
    doc.text(eur(valor), x0 + labelW + bw + 2, midY);
  }

  // Línea de referencia del eje
  doc.setDrawColor(200, 205, 210);
  doc.setLineWidth(0.2);
  doc.line(x0 + labelW, y0 + h + 0.5, x0 + w - valueW, y0 + h + 0.5);
}

function drawAmortChart(
  doc: jsPDF,
  x0: number, y0: number, w: number, h: number,
  dm: { c_molde_total: number },
  dp: { c_resina: number; c_maquina: number; c_mano_obra: number },
  currentN: number,
): void {
  const cRunning = dp.c_resina + dp.c_maquina + dp.c_mano_obra;
  const cMolde   = dm.c_molde_total;

  const NS = [1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1_000_000];
  const data = NS.map(n => ({ n, cp: cRunning + cMolde / n }));

  const logMin = Math.log10(NS[0]);
  const logMax = Math.log10(NS[NS.length - 1]);
  const cpMin  = data[data.length - 1].cp * 0.88;
  const cpMax  = data[0].cp * 1.08;

  // Márgenes internos
  const pL = 30, pB = 14, pT = 4, pR = 6;
  const cx = x0 + pL, cy = y0 + pT;
  const cw = w - pL - pR, ch = h - pB - pT;

  const sx = (n: number)  => cx + cw * (Math.log10(n) - logMin) / (logMax - logMin);
  const sy = (cp: number) => cy + ch - ch * (cp - cpMin) / (cpMax - cpMin);

  // Fondo y borde del área
  doc.setFillColor(250, 251, 252);
  doc.setDrawColor(210, 214, 220);
  doc.setLineWidth(0.2);
  doc.rect(cx, cy, cw, ch, 'FD');

  // Líneas de cuadrícula horizontales (Y)
  const yTicks = 5;
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(140, 140, 140);
  for (let i = 0; i <= yTicks; i++) {
    const cp = cpMin + (cpMax - cpMin) * (i / yTicks);
    const yy = sy(cp);
    doc.setDrawColor(225, 228, 232);
    doc.setLineWidth(0.15);
    doc.line(cx, yy, cx + cw, yy);
    doc.setTextColor(120, 120, 120);
    doc.text(`${cp.toFixed(2)}€`, cx - 1.5, yy + 1.2, { align: 'right' });
  }

  // Líneas de cuadrícula verticales (X) + etiquetas
  const xLabels: [number, string][] = [
    [1_000, '1k'], [10_000, '10k'], [100_000, '100k'], [1_000_000, '1M'],
  ];
  for (const [n, lbl] of xLabels) {
    const xx = sx(n);
    doc.setDrawColor(225, 228, 232);
    doc.setLineWidth(0.15);
    doc.line(xx, cy, xx, cy + ch);
    doc.setTextColor(120, 120, 120);
    doc.text(lbl, xx, cy + ch + 5, { align: 'center' });
  }

  // Ejes
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(cx, cy, cx, cy + ch);        // Y
  doc.line(cx, cy + ch, cx + cw, cy + ch); // X

  // Curva de amortización
  doc.setDrawColor(...AZUL);
  doc.setLineWidth(0.7);
  for (let i = 0; i < data.length - 1; i++) {
    const [x1, y1] = [sx(data[i].n),   sy(data[i].cp)];
    const [x2, y2] = [sx(data[i+1].n), sy(data[i+1].cp)];
    const inRange = (yy: number) => yy >= cy && yy <= cy + ch;
    if (inRange(y1) || inRange(y2)) doc.line(x1, y1, x2, y2);
  }

  // Puntos de datos
  doc.setFillColor(...AZUL);
  for (const pt of data) {
    const yy = sy(pt.cp);
    if (yy >= cy && yy <= cy + ch) doc.circle(sx(pt.n), yy, 0.9, 'F');
  }

  // Línea de referencia: volumen actual
  if (currentN >= NS[0] && currentN <= NS[NS.length - 1]) {
    const xxN = sx(currentN);
    const cpN = cRunning + cMolde / currentN;
    const yyN = sy(cpN);
    // Línea punteada verde
    doc.setDrawColor(0, 183, 74);
    doc.setLineWidth(0.4);
    let yy = cy;
    while (yy < cy + ch) {
      doc.line(xxN, yy, xxN, Math.min(yy + 1.5, cy + ch));
      yy += 2.8;
    }
    // Punto resaltado
    doc.setFillColor(0, 183, 74);
    if (yyN >= cy && yyN <= cy + ch) doc.circle(xxN, yyN, 1.4, 'F');
    // Etiqueta
    const lblX = xxN < cx + cw * 0.75 ? xxN + 2 : xxN - 2;
    const align = xxN < cx + cw * 0.75 ? 'left' : 'right';
    doc.setFontSize(6.5);
    doc.setTextColor(0, 150, 60);
    const nLbl = currentN >= 1_000_000
      ? `${(currentN/1_000_000).toFixed(1)}M pzas`
      : `${(currentN/1_000).toFixed(0)}k pzas`;
    doc.text(`N = ${nLbl}`, lblX, cy + 9, { align });
    doc.text(`${cpN.toFixed(4)} €/pza`, lblX, cy + 14, { align });
  }

  // Título de ejes
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Volumen de producción (piezas)', cx + cw / 2, y0 + h, { align: 'center' });
  doc.text('€ / pieza', x0 + 4, cy + ch / 2, { angle: 90, align: 'center' });
}

function getY(doc: jsPDF): number {
  return (doc as unknown as { lastAutoTable?: { finalY?: number } })
    .lastAutoTable?.finalY ?? 0;
}

const AZUL  = [0, 112, 243] as [number, number, number];
const GRIS  = [245, 247, 250] as [number, number, number];
const TEXTO = [55, 65, 81]   as [number, number, number];
const MARGEN = 15;
const ANCHO  = 210 - MARGEN * 2; // 180 mm

function seccion(doc: jsPDF, titulo: string, y: number): void {
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...TEXTO);
  doc.text(titulo, MARGEN, y);
}

export async function exportarPDF(d: DatosPDF): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = MARGEN;
  const fechaHoy = new Date().toLocaleDateString('es-ES', {
    day: '2-digit', month: 'long', year: 'numeric',
  });

  // ── Encabezado ─────────────────────────────────────────────────────────────
  doc.setFillColor(...AZUL);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('PRESUPUESTO DE MOLDE DE INYECCIÓN', MARGEN, 11.5);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Pieza: ${d.nombrePieza}`, MARGEN, 20);
  doc.text(fechaHoy, 210 - MARGEN, 20, { align: 'right' });
  y = 35;

  const tolLabel: Record<string, string> = {
    normal: 'Normal (ISO IT10–IT14)', fina: 'Fina ±0,025 mm', muy_fina: 'Muy fina ±0,001 mm',
  };

  // ── 1. Datos de la pieza ───────────────────────────────────────────────────
  seccion(doc, '1. DATOS DE LA PIEZA', y); y += 4;
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Parámetro', 'Valor']],
    body: [
      ['Masa de la pieza',          `${d.masa_g} g`],
      ['Espesor máximo de pared',   `${d.espesor_max_mm} mm`],
      ['Volumen (informativo)',      d.volumen_cm3 ? `${d.volumen_cm3} cm³` : '—'],
      ['Bounding box (X × Y × Z)',  `${d.bbox_x_mm} × ${d.bbox_y_mm} × ${d.bbox_z_mm} mm`],
      ['Acabado SPI',               d.acabado_spi],
      ['Tolerancia',                tolLabel[d.tolerancia] ?? d.tolerancia],
    ],
    headStyles: { fillColor: AZUL },
    alternateRowStyles: { fillColor: GRIS },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 70 }, 1: { cellWidth: ANCHO - 70 } },
    margin: { left: MARGEN, right: MARGEN },
  });
  y = getY(doc) + 6;

  // ── 2. Parámetros del molde ────────────────────────────────────────────────
  seccion(doc, '2. PARÁMETROS DEL MOLDE', y); y += 4;
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Parámetro', 'Valor']],
    body: [
      ['Acero',                   d.resultado.snapshot.acero.designacion],
      ['Nº de cavidades',          String(d.n_cavidades)],
      ['Canal caliente',           d.canal_caliente ? 'Sí' : 'No'],
      ['Modo estimación',
       d.modo_horas === 'parametrico' ? 'Paramétrico (Boothroyd-Dewhurst)' : 'Experto'],
      ['Complejidad geométrica',
       d.modo_horas === 'parametrico' ? `${d.complejidad} / 10` : '—'],
    ],
    headStyles: { fillColor: AZUL },
    alternateRowStyles: { fillColor: GRIS },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 70 }, 1: { cellWidth: ANCHO - 70 } },
    margin: { left: MARGEN, right: MARGEN },
  });
  y = getY(doc) + 6;

  // ── 3. Resultados principales ──────────────────────────────────────────────
  const dm = d.resultado.desglose_molde;
  const dp = d.resultado.desglose_pieza;
  seccion(doc, '3. RESULTADOS PRINCIPALES', y); y += 4;
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Concepto', 'Valor']],
    body: [
      ['Coste total del molde',       eur(dm.c_molde_total)],
      ['Coste por pieza',             eur(dp.c_pieza_total, 4)],
      ['Coste total del proyecto',    eur(d.N_total_piezas * dp.c_pieza_total)],
      ['Tiempo enfriamiento (Kunze)', `${dp.t_enfriamiento_s} s`],
      ['Tiempo de ciclo total',       `${dp.t_ciclo_s} s`],
      ['Producción estimada',         `${dp.piezas_hora} pzas/h`],
      ['Volumen de producción',       `${d.N_total_piezas.toLocaleString('es-ES')} piezas`],
      ['Margen comercial aplicado',   `${d.margen_pct} %`],
    ],
    headStyles: { fillColor: AZUL },
    alternateRowStyles: { fillColor: GRIS },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 90 }, 1: { cellWidth: ANCHO - 90 } },
    margin: { left: MARGEN, right: MARGEN },
  });
  y = getY(doc) + 6;

  // ── 4. Desglose del molde ──────────────────────────────────────────────────
  seccion(doc, '4. DESGLOSE COSTE DEL MOLDE', y); y += 4;
  const h = dm.horas;
  const m = dm.c_mecanizado;
  const filasMolde: string[][] = [
    ['Diseño CAD/CAM',                    `${h.diseno} h`,              eur(dm.c_diseno)],
    ['Material — Portamolde',             '—',                          eur(dm.c_material.portamolde)],
    ['Material — Acero de cavidad',       '—',                          eur(dm.c_material.acero_cavidad)],
    ['Material — Componentes norm.',      '—',                          eur(dm.c_material.componentes_normalizados)],
    ...(dm.c_material.canal_caliente > 0
      ? [['Material — Canal caliente', '—', eur(dm.c_material.canal_caliente)]]
      : []),
    ['Fresado CNC',                       `${h.fresado} h`,             eur(m.fresado)],
    ['Torneado CNC',                      `${h.torneado} h`,            eur(m.torneado)],
    ['Taladrado (refrigeración)',          `${h.taladrado_refrigeracion} h`, eur(m.taladrado_refrigeracion)],
    ['EDM penetración',                   `${h.edm_penetracion} h`,     eur(m.edm_penetracion)],
    ['EDM hilo (WEDM)',                   `${h.edm_hilo} h`,            eur(m.edm_hilo)],
    ['Rectificado',                       `${h.rectificado} h`,         eur(m.rectificado)],
    ...(m.recargo_tolerancia > 0
      ? [['↳ Recargo tolerancia (mec.)', '—', eur(m.recargo_tolerancia)]]
      : []),
    ['Pulido manual',                     `${h.pulido} h`,              eur(dm.c_acabado.pulido)],
    ...(dm.c_acabado.recargo_tolerancia > 0
      ? [['↳ Recargo tolerancia (acab.)', '—', eur(dm.c_acabado.recargo_tolerancia)]]
      : []),
    ['Montaje y ajuste',                  `${h.montaje} h`,             eur(dm.c_montaje)],
    ['Pruebas de inyección',              `${h.pruebas} h`,             eur(dm.c_pruebas)],
    ['Subtotal molde',                    '',                           eur(dm.c_molde_subtotal)],
    ['Overhead producción',               '',                           eur(dm.overhead_eur)],
    ['Margen comercial',                  '',                           eur(dm.margen_eur)],
    ['TOTAL MOLDE',                       '',                           eur(dm.c_molde_total)],
  ];
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Partida', 'Horas', 'Importe']],
    body: filasMolde,
    headStyles: { fillColor: AZUL },
    alternateRowStyles: { fillColor: GRIS },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { cellWidth: ANCHO - 52 },
      1: { cellWidth: 22, halign: 'right' },
      2: { cellWidth: 30, halign: 'right' },
    },
    margin: { left: MARGEN, right: MARGEN },
  });

  // ── Nueva página ───────────────────────────────────────────────────────────
  doc.addPage();
  y = MARGEN;

  // ── 5. Desglose pieza ──────────────────────────────────────────────────────
  seccion(doc, '5. DESGLOSE COSTE POR PIEZA', y); y += 4;
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Concepto', 'Importe']],
    body: [
      ['C. resina (con merma)',      eur(dp.c_resina, 4)],
      ['C. máquina inyectora',      eur(dp.c_maquina, 4)],
      ['C. mano de obra',            eur(dp.c_mano_obra, 4)],
      ['C. amortización molde',      eur(dp.c_amortizacion_molde, 4)],
      ['COSTE POR PIEZA',            eur(dp.c_pieza_total, 4)],
    ],
    headStyles: { fillColor: AZUL },
    alternateRowStyles: { fillColor: GRIS },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { cellWidth: ANCHO - 40, fontStyle: 'bold' },
      1: { cellWidth: 40, halign: 'right' },
    },
    margin: { left: MARGEN, right: MARGEN },
  });
  y = getY(doc) + 6;

  // ── 6. Curva de amortización (tabla) ───────────────────────────────────────
  seccion(doc, '6. CURVA DE AMORTIZACIÓN', y); y += 4;
  const puntos = [1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1_000_000];
  const cRunning = dp.c_resina + dp.c_maquina + dp.c_mano_obra;
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Volumen de producción', 'Coste/pieza', 'Coste total proyecto']],
    body: puntos.map((n) => {
      const cp = cRunning + dm.c_molde_total / n;
      return [`${n.toLocaleString('es-ES')} pzas`, eur(cp, 4), eur(n * cp)];
    }),
    headStyles: { fillColor: AZUL },
    alternateRowStyles: { fillColor: GRIS },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { cellWidth: 55 },
      1: { cellWidth: 40, halign: 'right' },
      2: { cellWidth: ANCHO - 95, halign: 'right' },
    },
    margin: { left: MARGEN, right: MARGEN },
  });
  y = getY(doc) + 6;

  // ── 7. Desglose gráfico (vectorial) ─────────────────────────────────────────
  let secIdx = 7;
  const desgloseH = 52;
  if (y + desgloseH + 14 > 280) { doc.addPage(); y = MARGEN; }
  seccion(doc, `${secIdx++}. DESGLOSE GRÁFICO DEL COSTE DEL MOLDE`, y); y += 5;
  drawDesgloseChart(doc, MARGEN, y, ANCHO, desgloseH, dm);
  y += desgloseH + 10;

  // ── 8. Curva de amortización (vectorial) ─────────────────────────────────────
  const chartH = 68;
  if (y + chartH + 16 > 280) { doc.addPage(); y = MARGEN; }
  seccion(doc, `${secIdx++}. CURVA DE AMORTIZACIÓN (GRÁFICO)`, y); y += 5;
  drawAmortChart(doc, MARGEN, y, ANCHO, chartH, dm, dp, d.N_total_piezas);
  y += chartH + 10;

  // ── Trazabilidad ────────────────────────────────────────────────────────────
  if (y + 40 > 280) { doc.addPage(); y = MARGEN; }
  seccion(doc, `${secIdx}. TRAZABILIDAD DE COEFICIENTES`, y); y += 5;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Coeficientes extraídos de la base de datos del sistema. Métodos: Boothroyd-Dewhurst ` +
    `(horas paramétrico), Kunze (enfriamiento). Generado el ${fechaHoy}.`,
    MARGEN, y, { maxWidth: ANCHO }
  );
  y += 10;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Clave tarifa', 'Valor (€/h)']],
    body: Object.entries(d.resultado.snapshot.tarifas).map(([k, v]) => [k, String(v)]),
    headStyles: { fillColor: [100, 116, 139] as [number, number, number] },
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 90 },
      1: { cellWidth: ANCHO - 90, halign: 'right' },
    },
    margin: { left: MARGEN, right: MARGEN },
  });
  y = getY(doc) + 4;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Clave factor', 'Valor']],
    body: Object.entries(d.resultado.snapshot.factores).map(([k, v]) => [k, String(v)]),
    headStyles: { fillColor: [100, 116, 139] as [number, number, number] },
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 120 },
      1: { cellWidth: ANCHO - 120, halign: 'right' },
    },
    margin: { left: MARGEN, right: MARGEN },
  });

  // ── Pie de página ───────────────────────────────────────────────────────────
  const nPags = doc.getNumberOfPages();
  for (let i = 1; i <= nPags; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(156, 163, 175);
    doc.text(
      'Presupuestador de Moldes de Inyección — TFG — Grado en Ingeniería Mecánica',
      105, 292, { align: 'center' }
    );
    doc.text(`${i} / ${nPags}`, 210 - MARGEN, 292, { align: 'right' });
  }

  const nombre = `presupuesto_${d.nombrePieza.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
  doc.save(nombre);
}
