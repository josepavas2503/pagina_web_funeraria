# Página web de la funeraria

Administra pólizas, personas, colillas de pago, facturas de caja, gastos, liquidación y fallecidos.
Node.js + Express, PostgreSQL y un bucket S3 para los PDF. Corre en Railway.

## Dónde cambiar cada cosa

| Quiero cambiar... | Archivo |
|---|---|
| Precios de las subas, fecha límite, ciudad | `src/config/reglas.js` |
| Cómo se calcula un pago | `src/modulos/colillas/cobro.js` |
| Cómo se reparte la liquidación | `src/modulos/liquidacion/totales.js` |
| Colores y letras de toda la página | `public/css/styles.css`, al comienzo |
| El buscador por socio o documento | `public/js/vistas/buscador.js` |
| Qué casillas de una póliza se pueden modificar | `public/js/vistas/poliza-consultar.js` y `EDITABLES` en `personas.servicio.js` |
| Una pantalla | `public/js/vistas/` |
| Las tablas | un archivo nuevo en `src/db/migraciones/` |

Cada módulo de `src/modulos/` separa tres cosas: `rutas` (las direcciones), `servicio` (las reglas)
y `repositorio` (el SQL). La lista de módulos está en `src/app.js`.

## Agregar la suba 2027

Agregar una línea en `SUBAS`, en `src/config/reglas.js`, y mover `FECHA_LIMITE_POLIZA_NUEVA`.
La base no cambia: la columna `suba` de cada póliza guarda los años ya aplicados, por ejemplo `2025,2026`.

Las migraciones se aplican solas al iniciar, una vez cada una. No edite una que ya se aplicó: cree otra.

## Variables de entorno

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL |
| `AWS_S3_BUCKET_NAME`, `AWS_ENDPOINT_URL`, `AWS_DEFAULT_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Bucket de los PDF |
| `CLAVE_LIQUIDACION_JEFE1`, `CLAVE_LIQUIDACION_JEFE2` | Sin las dos no se puede liquidar |
| `DATABASE_SSL=false` | Solo para una base local sin SSL |

Nunca escriba claves en el código.

## Correr y probar

```
npm ci
npm start
npm test
```

`npm test` prueba los cálculos. Para probar también la API, defina `TEST_DATABASE_URL` con una base
**local y vacía**: se borra en cada corrida.
