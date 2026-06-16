-- =============================================================
-- Seed v3 — valores de las tablas 2.A, 2.B, 2.C y 2.D del TFG
--
-- Metodología de precio: media aritmética del rango orientativo.
-- Todos los precios marcados "orientativo TFG - calibrar" deben
-- sustituirse por índices en vivo o presupuestos de distribuidor
-- antes de la defensa.
--
-- Propiedades térmicas: Granta CES EduPack 2023;
--   Rosato "Injection Molding Handbook" 3ª ed. (2000) cap. 3 y 7;
--   Moldflow Plastics Insight 2023 material library.
-- =============================================================

SET NAMES utf8mb4;
USE tfg_moldes;

-- Limpiar en orden inverso de FK para poder re-ejecutar el seed
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE historial_tarifa;
TRUNCATE TABLE historial_factor;
TRUNCATE TABLE presupuestos;
TRUNCATE TABLE piezas;
TRUNCATE TABLE proyectos;
TRUNCATE TABLE factores_recargo;
TRUNCATE TABLE tarifas_proceso;
TRUNCATE TABLE materiales_acero;
TRUNCATE TABLE materiales_resina;
SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================
-- Tabla 2.A — Resinas (€/kg, Europa ~2025, virgen, grado inyección)
-- precio_kg_eur = media del rango; fuente = "orientativo TFG - calibrar"
-- Propiedades térmicas: ver fuentes bibliográficas en cabecera.
--
-- difusividad_termica_m2s en SI (m²/s).  Ejemplos:
--   PP  ≈ 9,6 × 10⁻⁸   ABS ≈ 1,06 × 10⁻⁷   PC ≈ 1,18 × 10⁻⁷
--   PA6 ≈ 1,02 × 10⁻⁷  POM ≈ 0,89 × 10⁻⁷
-- =============================================================
INSERT INTO materiales_resina
  (nombre, abreviatura, densidad_g_cm3, difusividad_termica_m2s,
   temp_masa_c, temp_molde_c, temp_expulsion_c, precio_kg_eur, fuente)
VALUES
  -- PP  rango 1,10–1,50 → media 1,30
  ('Polipropileno',
   'PP',    0.905, 9.60e-8,
   230.0, 40.0, 100.0,  1.30,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023'),

  -- PE-HD  rango 1,10–1,50 → media 1,30
  ('Polietileno Alta Densidad',
   'PE-HD', 0.955, 9.20e-8,
   220.0, 30.0,  90.0,  1.30,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023'),

  -- PS  rango 1,30–1,70 → media 1,50
  ('Poliestireno',
   'PS',    1.050, 1.05e-7,
   220.0, 30.0,  80.0,  1.50,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023'),

  -- ABS  rango 1,70–2,20 → media 1,95
  ('Acrilonitrilo Butadieno Estireno',
   'ABS',   1.050, 1.06e-7,
   240.0, 50.0,  88.0,  1.95,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Moldflow Plastics Insight 2023'),

  -- PMMA  rango 2,20–3,00 → media 2,60
  ('Polimetilmetacrilato (Plexiglás)',
   'PMMA',  1.180, 1.07e-7,
   245.0, 65.0,  85.0,  2.60,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023'),

  -- POM  rango 2,20–3,00 → media 2,60
  ('Polióxido de metileno (Acetal / POM-C)',
   'POM',   1.420, 8.90e-8,
   200.0, 80.0, 110.0,  2.60,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023'),

  -- PA6  rango 2,20–3,00 → media 2,60
  ('Poliamida 6 (Nylon 6)',
   'PA6',   1.140, 1.02e-7,
   250.0, 60.0,  90.0,  2.60,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Rosato cap.3'),

  -- PC  rango 2,50–3,50 → media 3,00
  ('Policarbonato',
   'PC',    1.200, 1.18e-7,
   300.0, 80.0, 125.0,  3.00,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Moldflow Plastics Insight 2023'),

  -- PC/ABS  rango 2,50–3,50 → media 3,00
  ('PC/ABS (blend)',
   'PC-ABS',1.130, 1.12e-7,
   260.0, 70.0, 110.0,  3.00,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Moldflow Plastics Insight 2023'),

  -- PA66  rango 2,80–3,80 → media 3,30
  ('Poliamida 66 (Nylon 66)',
   'PA66',  1.140, 9.80e-8,
   275.0, 70.0, 100.0,  3.30,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023'),

  -- PA66 GF30  rango 3,00–4,50 → media 3,75
  ('Poliamida 66 con fibra de vidrio 30 %',
   'PA66-GF30', 1.360, 9.50e-8,
   290.0, 80.0, 110.0,  3.75,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023'),

  -- TPU  rango 3,00–5,00 → media 4,00
  ('Poliuretano termoplástico',
   'TPU',   1.200, 1.05e-7,
   210.0, 30.0,  50.0,  4.00,
   'orientativo TFG - calibrar | tabla 2.A | térmicas: Granta CES EduPack 2023');


-- =============================================================
-- Tabla 2.B — Acero de molde (€/kg, placa preendurecida, España)
-- precio_kg_eur = media del rango; fuente = "orientativo TFG - calibrar"
-- Nota: el acero representa solo el 5–10 % del coste final del molde.
-- =============================================================
INSERT INTO materiales_acero (designacion, norma, precio_kg_eur, densidad_g_cm3, uso, fuente)
VALUES
  -- 1.2311 (P20)  rango 3,5–6 → media 4,75
  ('P20 / 1.2311',
   'DIN 1.2311 · AISI P20',
   4.75, 7.85,
   'Moldes medianos, series medias (<300 000 piezas). Pretemplado 28-34 HRC.',
   'orientativo TFG - calibrar | tabla 2.B | Böhler Uddeholm España'),

  -- 1.2738 (P20+Ni)  rango 4–8 → media 6,00
  ('P20+Ni / 1.2738',
   'DIN 1.2738 · AISI P20+Ni',
   6.00, 7.85,
   'Moldes grandes, buen pulido. Mayor templabilidad en sección gruesa.',
   'orientativo TFG - calibrar | tabla 2.B | Böhler Uddeholm España'),

  -- 1.2343/1.2344 (H11/H13)  rango 6–12 → media 9,00
  ('H11/H13 / 1.2343-1.2344',
   'DIN 1.2344 · AISI H13',
   9.00, 7.76,
   'Alta exigencia, materiales abrasivos (GF). Series >1 000 000 piezas.',
   'orientativo TFG - calibrar | tabla 2.B | Assab Tool Steel Solutions 2023'),

  -- 1.2083/1.2316 (inox)  rango 8–15 → media 11,50
  ('Inox / 1.2083-1.2316',
   'DIN 1.2083 · AISI 420',
   11.50, 7.70,
   'Ambientes corrosivos (PVC, PA+GF), piezas ópticas/médicas. Pulimentable espejo.',
   'orientativo TFG - calibrar | tabla 2.B | Böhler Uddeholm España'),

  -- Aluminio 7075 / Alumold  rango 8–14 → media 11,00
  ('Aluminio 7075 / Alumold',
   'AMS 2770 / EN 7075-T6',
   11.00, 2.81,
   'Prototipos y series muy cortas (<10 000 piezas). Alta conductividad térmica.',
   'orientativo TFG - calibrar | tabla 2.B');


-- =============================================================
-- Tabla 2.C — Tarifas horarias (€/h, taller utillaje España)
-- Incluyen máquina + operario según la tabla de referencia.
-- precio = media del rango; fuente = "orientativo TFG - calibrar"
-- =============================================================
INSERT INTO tarifas_proceso (proceso, tarifa_eur_hora, descripcion, fuente)
VALUES
  -- Diseño / CAD-CAM  rango 45–65 → media 55
  ('diseno_cad_cam',
   55.00,
   'Diseño 3D del molde + programación CAM + planos de fabricación. Incluye ingeniero.',
   'orientativo TFG - calibrar | tabla 2.C | rango 45–65 €/h'),

  -- Fresado CNC 3 ejes  rango 40–60 → media 50
  ('fresado_cnc_3ejes',
   50.00,
   'Fresado CNC 3 ejes. Incluye máquina + operario.',
   'orientativo TFG - calibrar | tabla 2.C | rango 40–60 €/h'),

  -- Fresado CNC 5 ejes / alta velocidad  rango 60–90 → media 75
  ('fresado_cnc_5ejes',
   75.00,
   'Fresado CNC alta velocidad / 5 ejes simultáneos. Para geometrías complejas.',
   'orientativo TFG - calibrar | tabla 2.C | rango 60–90 €/h'),

  -- Torneado CNC  rango 35–55 → media 45
  ('torneado_cnc',
   45.00,
   'Torneado CNC para elementos cilíndricos del molde (bebederos, expulsores).',
   'orientativo TFG - calibrar | tabla 2.C | rango 35–55 €/h'),

  -- Taladrado profundo  rango 40–60 → media 50
  ('taladrado_profundo',
   50.00,
   'Taladrado profundo (BTA/DF) para circuitos de refrigeración del molde.',
   'orientativo TFG - calibrar | tabla 2.C | rango 40–60 €/h'),

  -- EDM penetración  rango 45–70 → media 57,50
  ('edm_penetracion',
   57.50,
   'Electroerosión por penetración (die sinking). Para nervios y zonas de difícil acceso.',
   'orientativo TFG - calibrar | tabla 2.C | rango 45–70 €/h'),

  -- EDM hilo (WEDM)  rango 45–65 → media 55
  ('edm_hilo',
   55.00,
   'Electroerosión por hilo (WEDM). Para perfiles prismáticos y placas de corte.',
   'orientativo TFG - calibrar | tabla 2.C | rango 45–65 €/h'),

  -- Rectificado  rango 40–60 → media 50
  ('rectificado',
   50.00,
   'Rectificado plano / cilíndrico para planos de partición y guías.',
   'orientativo TFG - calibrar | tabla 2.C | rango 40–60 €/h'),

  -- Pulido manual  rango 30–45 → media 37,50
  ('pulido_manual',
   37.50,
   'Pulido manual de cavidades. El tiempo depende del grado SPI exigido.',
   'orientativo TFG - calibrar | tabla 2.C | rango 30–45 €/h'),

  -- Ajuste / montaje de banco  rango 35–50 → media 42,50
  ('montaje_ajuste',
   42.50,
   'Montaje del molde, ajuste de holguras y primera inyección.',
   'orientativo TFG - calibrar | tabla 2.C | rango 35–50 €/h'),

  -- Pruebas de inyección  rango 60–120 → media 90
  -- (representa el coste de la inyectora + operario en producción/pruebas)
  ('prueba_inyeccion',
   90.00,
   'Pruebas de inyección en máquina (tryout). Máquina + operario. '
   'Se usa como tarifa de referencia de producción cuando no se dispone de dato específico.',
   'orientativo TFG - calibrar | tabla 2.C | rango 60–120 €/h según tonelaje');


-- =============================================================
-- Tabla 2.D — Factores y recargos
-- Los factores de tolerancia son MULTIPLICADORES sobre el coste base
-- (tolerancia normal = × 1,0; estrecha = × 1,25; precisión = × 1,45).
-- =============================================================
INSERT INTO factores_recargo (clave, valor, descripcion, fuente)
VALUES
  -- ── Tolerancias (tabla 2.D) ──────────────────────────────
  -- Tolerancia normal: sin recargo → × 1,00
  ('factor_tolerancia_normal',
   1.00,
   'Sin recargo por tolerancia. Tolerancias estándar IT12-IT14.',
   'orientativo TFG - calibrar | tabla 2.D | ISO 286-1:2010'),

  -- Tolerancia estrecha ±0,025 mm → recargo +20–30 %, media +25 % → × 1,25
  ('factor_tolerancia_fina',
   1.25,
   'Tolerancia estrecha ±0,025 mm. Recargo +25 % (media del rango +20–30 %) sobre costes de molde.',
   'orientativo TFG - calibrar | tabla 2.D'),

  -- Tolerancia de precisión ±0,001 mm → recargo +40–50 %, media +45 % → × 1,45
  ('factor_tolerancia_muy_fina',
   1.45,
   'Tolerancia de precisión ±0,001 mm. Recargo +45 % (media del rango +40–50 %) sobre costes de molde.',
   'orientativo TFG - calibrar | tabla 2.D'),

  -- ── Merma / scrap (tabla 2.D) ──────────────────────────
  -- rango 2–8 % → media 5 %
  ('merma_canal_colada',
   0.05,
   'Fracción de material adicional sobre la masa de pieza para canal de colada, bebedero y recortes. '
   'Media del rango 2–8 %. Canal caliente reduce a 0–2 %.',
   'orientativo TFG - calibrar | tabla 2.D'),

  -- ── Gastos generales / overhead (tabla 2.D) ────────────
  -- rango 15–25 % → media 20 %
  ('overhead_produccion',
   0.20,
   'Gastos generales sobre (coste ciclo + material): energía, mantenimiento, administración. '
   'Media del rango 15–25 %.',
   'orientativo TFG - calibrar | tabla 2.D'),

  -- ── Margen / beneficio (tabla 2.D) ────────────────────
  -- rango 10–20 % → media 15 %
  ('margen_comercial',
   0.15,
   'Margen comercial sobre precio de coste. Media del rango 10–20 %. '
   'Se aplica de forma independiente a molde y a pieza.',
   'orientativo TFG - calibrar | tabla 2.D'),

  -- ── Complejidad geométrica del molde ───────────────────
  -- (no están en las tablas del guía; valores propios estimados)
  ('factor_complejidad_baja',
   1.00,
   'Pieza prismática: sin contrasalidas, partición plana, acabado estándar.',
   'orientativo TFG - calibrar | estimación propia'),

  ('factor_complejidad_media',
   1.50,
   'Pieza con alguna corredera, 2-3 particiones, tolerancias medias.',
   'orientativo TFG - calibrar | estimación propia'),

  ('factor_complejidad_alta',
   2.20,
   'Pieza compleja: múltiples correderas/colapsables, pared fina (<1,5 mm), tolerancias ajustadas.',
   'orientativo TFG - calibrar | estimación propia'),

  -- ── Acabados SPI (recargo adicional sobre coste molde) ─
  ('recargo_acabado_A',
   0.12,
   'Acabados espejo SPI A1-A3 (pulido diamante). +12 % sobre coste bruto de molde.',
   'orientativo TFG - calibrar | estimación propia'),

  ('recargo_acabado_B',
   0.06,
   'Acabados semilustrados SPI B1-B3 (papel de lija + pulido). +6 %.',
   'orientativo TFG - calibrar | estimación propia'),

  ('recargo_acabado_C',
   0.02,
   'Acabados mate SPI C1-C3 (granallado fino). +2 %.',
   'orientativo TFG - calibrar | estimación propia'),

  ('recargo_acabado_D',
   0.04,
   'Acabados texturizados SPI D1-D3 (EDM o fotoquímico). +4 %.',
   'orientativo TFG - calibrar | estimación propia'),

  -- ── Parámetros del modelo de dimensionado ──────────────
  ('factor_bloque_molde',
   2.50,
   'Multiplicador sobre volumen de cavidad para calcular bloque de acero bruto.',
   'orientativo TFG - calibrar | Rosato cap.10'),

  ('horas_base_diseno_cad',
   20.00,
   'Horas base de diseño CAD/CAM para molde 1 cavidad, complejidad baja.',
   'orientativo TFG - calibrar'),

  ('horas_base_mecanizado_fresado',
   30.00,
   'Horas base de fresado CNC para cavidad simple (1 cavidad, complejidad baja).',
   'orientativo TFG - calibrar'),

  ('horas_base_mecanizado_edm',
   10.00,
   'Horas base de EDM para cavidad simple (1 cavidad, complejidad baja).',
   'orientativo TFG - calibrar'),

  ('horas_base_montaje',
   8.00,
   'Horas base de montaje y ajuste para molde 1 cavidad, complejidad baja.',
   'orientativo TFG - calibrar'),

  ('recargo_tratamientos_molde',
   0.08,
   'Recargo sobre (acero + mecanizado) para temple, revenido, nitruración y pulidos básicos. '
   'Rango típico sector 5-12 %.',
   'orientativo TFG - calibrar | ASCAMM 2023'),

  ('t_apertura_expulsion_cierre_s',
   6.00,
   'Tiempo fijo de apertura + expulsión + cierre del molde en segundos. '
   'Se suma al tiempo de enfriamiento calculado por la fórmula de Kunze.',
   'orientativo TFG - calibrar | rango típico 3-10 s');


-- =============================================================
-- Coeficientes paramétricos del motor de cálculo
-- Método tipo Boothroyd-Dewhurst (a calibrar con datos reales)
-- Ref: Boothroyd G., Dewhurst P., Knight W.
--      "Product Design for Manufacture and Assembly" 3ª ed. (2010)
-- =============================================================
INSERT INTO factores_recargo (clave, valor, descripcion, fuente)
VALUES
  -- ── Exponente de complejidad ─────────────────────────────
  ('k_comp_exp',
   1.20,
   'Exponente de la ley potencial f(complejidad) = (c/5)^k. '
   'k=1.2 implica crecimiento superlineal moderado.',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Diseño CAD/CAM ───────────────────────────────────────
  ('k_base_diseno',
   25.00,
   'Horas base de diseño para complejidad=5, 1 cavidad, 0 correderas.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_cav_diseno',
   8.00,
   'Horas adicionales de diseño por cada cavidad añadida.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_corredera_diseno',
   12.00,
   'Horas adicionales de diseño por cada corredera/colapsable.',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Fresado CNC ──────────────────────────────────────────
  ('k_fresado_A',
   12.00,
   'Coeficiente A del fresado: H = A × (V/100)^exp_vol × (c/5)^exp_comp × √n_cav. '
   'Calibrado para V_bbox=100 cm³, complejidad=5, 1 cavidad → ~12 h.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_fresado_exp_vol',
   0.40,
   'Exponente de la ley potencial sobre volumen envolvente para fresado.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_fresado_exp_comp',
   1.00,
   'Exponente de la complejidad para fresado (lineal).',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Torneado CNC ─────────────────────────────────────────
  ('k_torneado_A',
   3.00,
   'Coeficiente A del torneado: H = A × (V/100)^exp_vol.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_torneado_exp_vol',
   0.30,
   'Exponente de la ley potencial sobre volumen para torneado.',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Taladrado profundo (refrigeración) ───────────────────
  ('k_taladrado_A',
   0.12,
   'Coeficiente A del taladrado: H = A × A_huella_cm2 × n_cav. '
   'Representa h/cm² de área de huella por cavidad.',
   'orientativo TFG - calibrar | método B-D'),

  -- ── EDM penetración ──────────────────────────────────────
  ('k_edm_pen_A',
   4.00,
   'Coeficiente A del EDM penetración: H = A × (c/5) × n_cav.',
   'orientativo TFG - calibrar | método B-D'),

  -- ── EDM hilo (WEDM) ──────────────────────────────────────
  ('k_edm_hilo_A',
   1.50,
   'Coeficiente A del EDM hilo: H = A × (c/5).',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Rectificado ──────────────────────────────────────────
  ('k_rect_A',
   0.04,
   'Coeficiente A del rectificado: H = A × A_huella_cm2 (h/cm²).',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Pulido (SPI) ─────────────────────────────────────────
  ('h_pulido_factor_cav_area',
   2.20,
   'Factor multiplicador de A_huella para estimar A_superficie_cavidad (incluye paredes y fondo).',
   'orientativo TFG - calibrar | método B-D'),
  ('h_pulido_A_cm2',
   0.18,
   'Horas de pulido por cm² de superficie de cavidad para grados SPI A1-A3 (espejo diamante).',
   'orientativo TFG - calibrar | método B-D'),
  ('h_pulido_B_cm2',
   0.07,
   'Horas de pulido por cm² para grados SPI B1-B3 (papel de lija + pulido).',
   'orientativo TFG - calibrar | método B-D'),
  ('h_pulido_C_cm2',
   0.02,
   'Horas de pulido por cm² para grados SPI C1-C3 (granallado fino).',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Montaje y ajuste ─────────────────────────────────────
  ('k_montaje',
   8.00,
   'Horas base de montaje para 1 cavidad sin correderas.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_montaje_cav_extra',
   3.00,
   'Horas adicionales de montaje por cada cavidad más allá de la primera.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_montaje_corredera',
   5.00,
   'Horas adicionales de montaje por cada corredera/colapsable.',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Pruebas de inyección ─────────────────────────────────
  ('k_pruebas',
   4.00,
   'Horas base de pruebas (tryout) para 1 cavidad sin correderas.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_pruebas_cav',
   1.00,
   'Horas adicionales de pruebas por cada cavidad.',
   'orientativo TFG - calibrar | método B-D'),
  ('k_pruebas_corredera',
   2.00,
   'Horas adicionales de pruebas por cada corredera.',
   'orientativo TFG - calibrar | método B-D'),

  -- ── Dimensionado del bloque de acero ─────────────────────
  ('margen_portamolde_mm',
   60.00,
   'Mm de material adicional a cada lado del bbox para el portamolde (bridas, canales, guías).',
   'orientativo TFG - calibrar | práctica habitual de taller'),
  ('factor_altura_portamolde',
   3.00,
   'El portamolde tiene factor × bbox_z de altura total (expulsores, placas, sistema de cierre).',
   'orientativo TFG - calibrar | práctica habitual de taller'),
  ('precio_kg_portamolde_eur',
   3.50,
   'Precio €/kg del acero estructural del portamolde (P20 placa estándar, no herramienta).',
   'orientativo TFG - calibrar | Böhler Uddeholm 2024'),
  ('factor_bloque_cavidad',
   0.25,
   'Fracción del volumen del portamolde que corresponde a los insertos de cavidad/núcleo '
   '(acero herramienta seleccionado).',
   'orientativo TFG - calibrar | estimación propia'),
  ('precio_drop_canal_caliente_eur',
   650.00,
   'Coste por punto de inyección (drop) de un sistema de canal caliente estándar.',
   'orientativo TFG - calibrar | presupuestos Mold-Masters/Husky ~2024');
