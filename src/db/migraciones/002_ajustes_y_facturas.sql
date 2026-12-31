-- 1. Que cada tabla numere sola sus registros (si ya lo hace, no cambia nada).
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['personas', 'colillas', 'gastos', 'saldo'] LOOP
        IF EXISTS (SELECT 1 FROM information_schema.columns
                   WHERE table_schema = 'public' AND table_name = t AND column_name = 'id'
                     AND column_default IS NULL AND is_identity = 'NO') THEN
            EXECUTE format('CREATE SEQUENCE %I OWNED BY %I.id', t || '_id_auto', t);
            EXECUTE format('SELECT setval(%L, COALESCE((SELECT MAX(id) FROM %I), 0) + 1, false)', t || '_id_auto', t);
            EXECUTE format('ALTER TABLE %I ALTER COLUMN id SET DEFAULT nextval(%L)', t, t || '_id_auto');
        END IF;
    END LOOP;
END $$;

-- 2. Dinero exacto: el tipo real pierde pesos en valores de más de 16 millones.
ALTER TABLE polizas  ALTER COLUMN valor_mes TYPE numeric(14,2);
ALTER TABLE colillas ALTER COLUMN valor     TYPE numeric(14,2);
ALTER TABLE gastos   ALTER COLUMN valor     TYPE numeric(14,2);
ALTER TABLE saldo    ALTER COLUMN valor     TYPE numeric(14,2), ALTER COLUMN saldo TYPE numeric(14,2);

-- 3. Datos que usan las funciones de gastos y liquidación.
ALTER TABLE gastos ADD COLUMN IF NOT EXISTS responsable text NOT NULL DEFAULT 'funeraria';
ALTER TABLE gastos ADD COLUMN IF NOT EXISTS revisado boolean NOT NULL DEFAULT false;
ALTER TABLE saldo  ADD COLUMN IF NOT EXISTS fecha date;

-- 4. Facturas de caja, según la hoja TABLAS del Excel.
CREATE TABLE IF NOT EXISTS facturas (
    id serial PRIMARY KEY,
    nombre text NOT NULL, documento text NOT NULL, telefono text, lugar text, nota text,
    valor_total numeric(14,2) NOT NULL,
    restante numeric(14,2) NOT NULL CHECK (restante >= 0),
    fecha date NOT NULL, usuario text NOT NULL
);
CREATE TABLE IF NOT EXISTS unidades_factura (
    id serial PRIMARY KEY,
    factura_id integer NOT NULL REFERENCES facturas(id) ON DELETE CASCADE,
    descripcion text NOT NULL, valor_unidad numeric(14,2) NOT NULL, cantidad integer NOT NULL
);
CREATE TABLE IF NOT EXISTS abonos_factura (
    id serial PRIMARY KEY,
    factura_id integer NOT NULL REFERENCES facturas(id),
    valor numeric(14,2) NOT NULL, fecha date NOT NULL, usuario text NOT NULL,
    liquidado boolean NOT NULL DEFAULT false
);

-- 5. Búsquedas rápidas.
CREATE INDEX IF NOT EXISTS personas_socio_idx ON personas (socio);
CREATE INDEX IF NOT EXISTS personas_documento_idx ON personas (documento);
CREATE INDEX IF NOT EXISTS colillas_socio_idx ON colillas (socio);
CREATE INDEX IF NOT EXISTS facturas_documento_idx ON facturas (documento);
CREATE INDEX IF NOT EXISTS unidades_factura_factura_idx ON unidades_factura (factura_id);
CREATE INDEX IF NOT EXISTS abonos_factura_factura_idx ON abonos_factura (factura_id);
