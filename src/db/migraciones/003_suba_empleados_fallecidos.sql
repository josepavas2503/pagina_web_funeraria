-- 1. Una sola columna para las subas: los años ya aplicados, por ejemplo '2025,2026'.
--    Primero se copia lo que decían las columnas por año y después se quitan.
ALTER TABLE polizas ADD COLUMN IF NOT EXISTS suba text;
UPDATE polizas SET suba = concat_ws(',', CASE WHEN suba_2025 THEN '2025' END, CASE WHEN suba_2026 THEN '2026' END);
ALTER TABLE polizas ALTER COLUMN suba SET DEFAULT '', ALTER COLUMN suba SET NOT NULL;
ALTER TABLE polizas DROP COLUMN suba_2025, DROP COLUMN suba_2026;

-- 2. Las tablas que faltaban de la hoja TABLAS del Excel.
CREATE TABLE IF NOT EXISTS empleados (
    id serial PRIMARY KEY,
    nombre text NOT NULL, documento text NOT NULL, fecha_creacion date NOT NULL,
    usuario text NOT NULL UNIQUE,
    contrasena_cifrada text NOT NULL, -- nunca la contraseña legible
    cargo text NOT NULL
);
CREATE TABLE IF NOT EXISTS fallecidos (
    id serial PRIMARY KEY,
    nombre text NOT NULL, documento text, tipo_servicio text, datos_servicio text,
    fecha_fallecimiento date NOT NULL, lugar text, telefono text
);
CREATE INDEX IF NOT EXISTS fallecidos_documento_idx ON fallecidos (documento);
