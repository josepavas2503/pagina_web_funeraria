-- Las tablas que ya existen en Railway. Si existen no se tocan; sirve para crear una base nueva igual.
CREATE TABLE IF NOT EXISTS polizas (
    socio integer PRIMARY KEY, valor_mes real, suba_2025 boolean, suba_2026 boolean,
    usuario text, telefono text, nota text
);
CREATE TABLE IF NOT EXISTS personas (
    id serial PRIMARY KEY, socio integer, nombre text, documento text, fecha_nacimiento date,
    fecha_afiliacion date, mayor_65 boolean, mayor_70 boolean, titular boolean,
    fallecio boolean, fecha_fallecimiento date
);
CREATE TABLE IF NOT EXISTS colillas (
    id serial PRIMARY KEY, socio integer, valor real, fecha date, fecha_desde date,
    fecha_hasta date, usuario text, liquidado boolean
);
CREATE TABLE IF NOT EXISTS gastos (
    id serial PRIMARY KEY, valor real, concepto text, usuario text, fecha date, liquidado boolean
);
CREATE TABLE IF NOT EXISTS saldo (
    id serial PRIMARY KEY, id_tipo text, concepto text, valor real, saldo real,
    usuario text, liquidado boolean
);
