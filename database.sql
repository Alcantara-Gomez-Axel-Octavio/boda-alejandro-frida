-- ============================================================================
-- PROYECTO: BODA EDITORIAL ECUESTRE - GESTIÓN DE INVITADOS, RSVP Y MESAS
-- BASE DE DATOS: axel_db (MySQL - Puerto 3307)
-- FECHA DEL EVENTO: 30 de Enero de 2027
-- FECHA LÍMITE DE CONFIRMACIÓN: 10 de Enero de 2027
-- ============================================================================
--
-- CREDENCIALES DE PRUEBA (CÓDIGOS DE ACCESO FAMILIAR PARA EL LOGIN):
-- ----------------------------------------------------------------------------
-- 1. Familia Alcántara Gómez     -> Código: ALCANTARA27   (5 integrantes)
-- 2. Familia Elizondo Valdés     -> Código: ELIZONDO27    (4 integrantes)
-- 3. Familia Villaseñor del Río  -> Código: VILLASENOR27  (3 integrantes)
-- 4. Familia Montejo Saldívar    -> Código: MONTEJO27     (4 integrantes)
-- 5. Familia Santibáñez Garza    -> Código: BODA2027      (2 integrantes)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS axel_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE axel_db;

-- Limpieza segura de tablas previas (en orden inverso de llaves foráneas)
DROP TRIGGER IF EXISTS trg_invitados_liberar_silla;
DROP TABLE IF EXISTS invitados;
DROP TABLE IF EXISTS mesas;
DROP TABLE IF EXISTS familias_personas;
DROP TABLE IF EXISTS personas;
DROP TABLE IF EXISTS familias;

-- ============================================================================
-- 1. TABLA: familias
-- ============================================================================
CREATE TABLE familias (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre_familia VARCHAR(150) NOT NULL,
  codigo_acceso VARCHAR(50) NOT NULL,
  notas TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_familias_codigo (codigo_acceso)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. TABLA: mesas
-- ============================================================================
CREATE TABLE mesas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero_mesa INT UNSIGNED NOT NULL,
  nombre_mesa VARCHAR(100) NULL,
  capacidad INT UNSIGNED NOT NULL DEFAULT 10,
  UNIQUE KEY uk_mesas_numero (numero_mesa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. TABLA: invitados
-- ============================================================================
CREATE TABLE invitados (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  familia_id INT UNSIGNED NOT NULL,
  nombre_completo VARCHAR(150) NOT NULL,
  asistira ENUM('pendiente', 'confirmado', 'declinado') NOT NULL DEFAULT 'pendiente',
  mesa_id INT UNSIGNED NULL DEFAULT NULL,
  numero_silla INT UNSIGNED NULL DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  -- Relaciones (Foreign Keys)
  CONSTRAINT fk_invitados_familia
    FOREIGN KEY (familia_id) REFERENCES familias (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_invitados_mesa
    FOREIGN KEY (mesa_id) REFERENCES mesas (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,

  -- Restricción clave: Evita que dos invitados ocupen la misma silla en la misma mesa
  -- (En MySQL, UNIQUE permite múltiples registros con NULL cuando aún no tienen asiento)
  UNIQUE KEY uk_mesa_silla (mesa_id, numero_silla),

  -- Índices de rendimiento para consultas por familia y estado
  INDEX idx_invitados_familia (familia_id),
  INDEX idx_invitados_asistira (asistira),

  -- Validación de rango de silla (1 al 10)
  CONSTRAINT chk_numero_silla
    CHECK (numero_silla IS NULL OR (numero_silla >= 1 AND numero_silla <= 10))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- REGLA DE NEGOCIO AUTOMÁTICA EN BD (TRIGGER):
-- Si un invitado cambia su estado a 'declinado' (o vuelve a 'pendiente'),
-- se liberan automáticamente su mesa_id y numero_silla (se ponen en NULL).
-- ============================================================================
CREATE TRIGGER trg_invitados_liberar_silla
BEFORE UPDATE ON invitados
FOR EACH ROW
SET
  NEW.mesa_id = IF(NEW.asistira <> 'confirmado', NULL, NEW.mesa_id),
  NEW.numero_silla = IF(NEW.asistira <> 'confirmado', NULL, NEW.numero_silla);

-- ============================================================================
-- DATOS SEMILLA (INSERT): 8 MESAS (10 SILLAS C/U = 80 LUGARES)
-- ============================================================================
INSERT INTO mesas (id, numero_mesa, nombre_mesa, capacidad) VALUES
  (1, 1, 'Mesa 1 · La Troje', 10),
  (2, 2, 'Mesa 2 · El Caballerango', 10),
  (3, 3, 'Mesa 3 · Los Alazanes', 10),
  (4, 4, 'Mesa 4 · San Gabriel', 10),
  (5, 5, 'Mesa 5 · El Lienzo', 10),
  (6, 6, 'Mesa 6 · La Cantera', 10),
  (7, 7, 'Mesa 7 · Los Olivos', 10),
  (8, 8, 'Mesa 8 · Hacienda Real', 10);

-- ============================================================================
-- DATOS SEMILLA (INSERT): FAMILIAS DE PRUEBA
-- ============================================================================
INSERT INTO familias (id, nombre_familia, codigo_acceso, notas) VALUES
  (1, 'Familia Alcántara Gómez', 'ALCANTARA27', 'Padrinos de honor. Preferencia cerca de la pista principal.'),
  (2, 'Familia Elizondo Valdés', 'ELIZONDO27', 'Amigos de la familia del novio desde hace 20 años.'),
  (3, 'Familia Villaseñor del Río', 'VILLASENOR27', 'Viajan desde Guadalajara para acompañar a los novios.'),
  (4, 'Familia Montejo Saldívar', 'MONTEJO27', 'Primos de la novia. Pendientes de confirmar asistencia.'),
  (5, 'Familia Santibáñez Garza', 'BODA2027', 'Invitados especiales de la hacienda.');

-- ============================================================================
-- DATOS SEMILLA (INSERT): INVITADOS POR FAMILIA
-- ============================================================================
INSERT INTO invitados (familia_id, nombre_completo, asistira, mesa_id, numero_silla) VALUES
  -- 1. Familia Alcántara Gómez (Código: ALCANTARA27) - 5 integrantes
  (1, 'Don Rodrigo Alcántara Montes', 'confirmado', 1, 1),
  (1, 'Doña Elena Gómez de Alcántara', 'confirmado', 1, 2),
  (1, 'Sebastián Alcántara Gómez', 'confirmado', 1, 3),
  (1, 'Valeria Alcántara Gómez', 'confirmado', NULL, NULL), -- Confirmada lista para elegir silla
  (1, 'Mateo Alcántara Gómez', 'pendiente', NULL, NULL),    -- Pendiente de confirmar

  -- 2. Familia Elizondo Valdés (Código: ELIZONDO27) - 4 integrantes
  (2, 'Fernando Elizondo Sierra', 'confirmado', 1, 6),
  (2, 'Lucía Valdés de Elizondo', 'confirmado', 1, 7),
  (2, 'Camila Elizondo Valdés', 'pendiente', NULL, NULL),
  (2, 'Andrés Elizondo Valdés', 'declinado', NULL, NULL),   -- Declinado (sin silla)

  -- 3. Familia Villaseñor del Río (Código: VILLASENOR27) - 3 integrantes
  (3, 'Alejandro Villaseñor Estrada', 'confirmado', 2, 1),
  (3, 'Mariana del Río de Villaseñor', 'confirmado', 2, 2),
  (3, 'Regina Villaseñor del Río', 'confirmado', NULL, NULL),

  -- 4. Familia Montejo Saldívar (Código: MONTEJO27) - 4 integrantes
  (4, 'Carlos Montejo Ibáñez', 'pendiente', NULL, NULL),
  (4, 'Sofía Saldívar de Montejo', 'pendiente', NULL, NULL),
  (4, 'Diego Montejo Saldívar', 'pendiente', NULL, NULL),
  (4, 'Natalia Montejo Saldívar', 'pendiente', NULL, NULL),

  -- 5. Familia Santibáñez Garza (Código: BODA2027) - 2 integrantes
  (5, 'Joaquín Santibáñez Cordero', 'confirmado', 3, 4),
  (5, 'Isabella Garza de Santibáñez', 'pendiente', NULL, NULL);
