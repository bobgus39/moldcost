-- =============================================================
-- Schema: tfg_moldes  (v2 — esquema completo TFG)
-- Presupuestador de moldes de inyección de plástico
-- =============================================================

CREATE DATABASE IF NOT EXISTS tfg_moldes
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tfg_moldes;

-- -------------------------------------------------------------
-- Tabla 2.A — Resinas: propiedades físicas y térmicas
-- difusividad_termica_m2s se almacena en SI (m²/s), p.e. 9.6e-8
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS materiales_resina (
  id                       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre                   VARCHAR(100)   NOT NULL,
  abreviatura              VARCHAR(20)    NOT NULL UNIQUE,
  densidad_g_cm3           DECIMAL(6,3)   NOT NULL  COMMENT 'g/cm³',
  difusividad_termica_m2s  DOUBLE         NOT NULL  COMMENT 'm²/s (orden 1e-7)',
  temp_masa_c              DECIMAL(5,1)   NOT NULL  COMMENT '°C — temperatura de inyección',
  temp_molde_c             DECIMAL(5,1)   NOT NULL  COMMENT '°C — temperatura del molde',
  temp_expulsion_c         DECIMAL(5,1)   NOT NULL  COMMENT '°C — temperatura de desmoldeo',
  precio_kg_eur            DECIMAL(8,3)   NOT NULL  COMMENT '€/kg',
  fuente                   VARCHAR(255)   NOT NULL,
  fecha_actualizacion      DATETIME       NOT NULL  DEFAULT CURRENT_TIMESTAMP
                                                    ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Tabla 2.B — Aceros de molde
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS materiales_acero (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  designacion   VARCHAR(60)   NOT NULL COMMENT 'Nombre comercial, ej: P20 / 1.2311',
  norma         VARCHAR(40)   NOT NULL COMMENT 'DIN/AISI/UNE, ej: DIN 1.2311',
  precio_kg_eur DECIMAL(8,3)  NOT NULL COMMENT '€/kg',
  densidad_g_cm3 DECIMAL(6,3) NOT NULL COMMENT 'g/cm³',
  uso           VARCHAR(255)  NOT NULL COMMENT 'Aplicación recomendada',
  fuente        VARCHAR(255)  NOT NULL,
  fecha         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                       ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Tabla 2.C — Tarifas de proceso (€/h)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tarifas_proceso (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  proceso         VARCHAR(80)   NOT NULL UNIQUE COMMENT 'Clave slug del proceso',
  tarifa_eur_hora DECIMAL(8,2)  NOT NULL,
  descripcion     TEXT,
  fuente          VARCHAR(255)  NOT NULL,
  fecha           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                         ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Historial de cambios de tarifas (trazabilidad académica)
CREATE TABLE IF NOT EXISTS historial_tarifa (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tarifa_id        INT UNSIGNED  NOT NULL,
  tarifa_anterior  DECIMAL(8,2)  NOT NULL,
  tarifa_nueva     DECIMAL(8,2)  NOT NULL,
  fecha_cambio     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo           VARCHAR(255)  NOT NULL,
  fuente_nueva     VARCHAR(255)  NOT NULL,
  CONSTRAINT fk_hist_tarifa
    FOREIGN KEY (tarifa_id) REFERENCES tarifas_proceso(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Tabla 2.D — Factores y recargos (adimensionales / porcentajes)
-- tolerancias, merma, overhead, margen, etc.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS factores_recargo (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  clave       VARCHAR(60)   NOT NULL UNIQUE COMMENT 'Identificador usado en el código',
  valor       DECIMAL(10,4) NOT NULL,
  descripcion TEXT,
  fuente      VARCHAR(255)  NOT NULL,
  fecha       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                     ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Historial de cambios de factores
CREATE TABLE IF NOT EXISTS historial_factor (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  factor_id        INT UNSIGNED  NOT NULL,
  valor_anterior   DECIMAL(10,4) NOT NULL,
  valor_nuevo      DECIMAL(10,4) NOT NULL,
  fecha_cambio     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo           VARCHAR(255)  NOT NULL,
  fuente_nueva     VARCHAR(255)  NOT NULL,
  CONSTRAINT fk_hist_factor
    FOREIGN KEY (factor_id) REFERENCES factores_recargo(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Proyectos — agrupan piezas y presupuestos
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS proyectos (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre         VARCHAR(150)  NOT NULL,
  cliente        VARCHAR(100),
  fecha_creacion DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notas          TEXT
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Piezas — geometría y material de cada pieza a presupuestar
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS piezas (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  proyecto_id         INT UNSIGNED  NOT NULL,
  nombre              VARCHAR(150)  NOT NULL,
  masa_g              DECIMAL(10,3) NOT NULL  COMMENT 'Masa de la pieza en g',
  espesor_max_mm      DECIMAL(8,2)  NOT NULL  COMMENT 'Espesor de pared máximo en mm (determina t_enfriamiento)',
  volumen_cm3         DECIMAL(10,4) NOT NULL  COMMENT 'Volumen de la pieza en cm³',
  bbox_x_mm           DECIMAL(8,2)  NOT NULL  COMMENT 'Bounding box X en mm',
  bbox_y_mm           DECIMAL(8,2)  NOT NULL  COMMENT 'Bounding box Y en mm',
  bbox_z_mm           DECIMAL(8,2)  NOT NULL  COMMENT 'Bounding box Z en mm',
  material_resina_id  INT UNSIGNED  NOT NULL,
  acabado_spi         ENUM('A1','A2','A3','B1','B2','B3','C1','C2','C3','D1','D2','D3')
                      NOT NULL DEFAULT 'B2'  COMMENT 'Norma SPI de acabado superficial',
  tolerancia          ENUM('normal','fina','muy_fina')
                      NOT NULL DEFAULT 'normal',
  CONSTRAINT fk_pieza_proyecto
    FOREIGN KEY (proyecto_id) REFERENCES proyectos(id) ON DELETE CASCADE,
  CONSTRAINT fk_pieza_material
    FOREIGN KEY (material_resina_id) REFERENCES materiales_resina(id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Presupuestos — resultado de cada estimación
-- desglose_json guarda snapshot inmutable de todos los valores
-- usados en el cálculo (trazabilidad para la defensa)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS presupuestos (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  proyecto_id         INT UNSIGNED  NOT NULL,
  pieza_id            INT UNSIGNED  NOT NULL,
  material_acero_id   INT UNSIGNED  NOT NULL,
  n_cavidades         SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  volumen_produccion  INT UNSIGNED  NOT NULL  COMMENT 'Piezas totales de vida del molde',
  margen_pct          DECIMAL(5,2)  NOT NULL DEFAULT 0,
  coste_molde_eur     DECIMAL(12,2) NOT NULL,
  coste_pieza_eur     DECIMAL(10,4) NOT NULL,
  desglose_json       JSON          NOT NULL  COMMENT 'Snapshot inmutable para trazabilidad',
  fecha               DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_presupuesto_proyecto
    FOREIGN KEY (proyecto_id) REFERENCES proyectos(id),
  CONSTRAINT fk_presupuesto_pieza
    FOREIGN KEY (pieza_id) REFERENCES piezas(id),
  CONSTRAINT fk_presupuesto_acero
    FOREIGN KEY (material_acero_id) REFERENCES materiales_acero(id)
) ENGINE=InnoDB;

-- Índices para JOINs frecuentes
CREATE INDEX idx_piezas_proyecto         ON piezas(proyecto_id);
CREATE INDEX idx_piezas_material         ON piezas(material_resina_id);
CREATE INDEX idx_presupuestos_proyecto   ON presupuestos(proyecto_id);
CREATE INDEX idx_presupuestos_pieza      ON presupuestos(pieza_id);
CREATE INDEX idx_historial_tarifa_id     ON historial_tarifa(tarifa_id);
CREATE INDEX idx_historial_factor_id     ON historial_factor(factor_id);
