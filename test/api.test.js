// Recorre la aplicación completa contra una base de prueba, que se BORRA en cada corrida.
// Uso: TEST_DATABASE_URL=postgres://usuario@localhost:5432/funeraria_prueba npm test
const test = require('node:test');
const assert = require('node:assert/strict');

const url = process.env.TEST_DATABASE_URL;
const local = url && ['localhost', '127.0.0.1'].includes(new URL(url).hostname);

test('API completa', { skip: local ? false : 'defina TEST_DATABASE_URL con una base local' }, async (t) => {
    Object.assign(process.env, {
        DATABASE_URL: url, DATABASE_SSL: 'false', CLAVE_LIQUIDACION_JEFE1: 'uno', CLAVE_LIQUIDACION_JEFE2: 'dos',
    });
    const { db, cerrar } = require('../src/db/conexion');
    const { migrar } = require('../src/db/migrar');

    // Las tablas como están hoy en Railway, en el caso más difícil: sin numeración automática.
    await db.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
        CREATE TABLE polizas (socio integer PRIMARY KEY, valor_mes real, suba_2025 boolean, suba_2026 boolean, usuario text, telefono text, nota text);
        CREATE TABLE personas (id integer PRIMARY KEY, socio integer, nombre text, documento text, fecha_nacimiento date, fecha_afiliacion date,
            mayor_65 boolean, mayor_70 boolean, titular boolean, fallecio boolean, fecha_fallecimiento date);
        CREATE TABLE colillas (id integer PRIMARY KEY, socio integer, valor real, fecha date, fecha_desde date, fecha_hasta date, usuario text, liquidado boolean);
        CREATE TABLE gastos (id integer PRIMARY KEY, valor real, concepto text, usuario text, fecha date, liquidado boolean);
        CREATE TABLE saldo (id integer PRIMARY KEY, id_tipo text, concepto text, valor real, saldo real, usuario text, liquidado boolean);
        INSERT INTO polizas VALUES (1, 20000, NULL, NULL, 'ana', '300', NULL);
        INSERT INTO personas VALUES (7, 1, 'María <b>Ruiz</b>', '111', '1950-05-01', '2020-01-01', true, true, NULL, NULL, NULL);`);
    await migrar();
    await migrar(); // repetirla no hace nada

    const servidor = require('../src/app').crearApp().listen(0);
    await new Promise((listo) => servidor.once('listening', listo));
    t.after(async () => { servidor.close(); await cerrar(); });

    const pedir = async (metodo, ruta, datos) => {
        const r = await fetch(`http://localhost:${servidor.address().port}${ruta}`, {
            method: metodo, headers: { 'Content-Type': 'application/json' }, body: datos && JSON.stringify(datos),
        });
        return { estado: r.status, datos: await r.json() };
    };
    const saldoActual = async () => (await pedir('GET', '/api/liquidacion')).datos.totales.saldo;

    await t.test('los datos existentes se conservan y se pueden usar', async () => {
        const [encontrada] = (await pedir('GET', '/api/polizas?documento=111')).datos;
        assert.equal(encontrada.socio, 1);
        const titular = await pedir('PUT', '/api/personas/7', { nombre: 'María', documento: '111', fecha_nacimiento: '1950-05-01', titular: true });
        assert.equal(titular.datos.titular, true);
        const nueva = await pedir('POST', '/api/polizas/1/personas', { nombre: 'Luis', documento: '222', fecha_nacimiento: '2000-01-01' });
        assert.equal(nueva.datos.id, 8);
        assert.equal((await pedir('PUT', '/api/personas/7', { nombre: 'María', titular: false })).estado, 409);
        assert.equal((await pedir('DELETE', '/api/personas/7')).estado, 409);
        await pedir('PUT', '/api/personas/8', { nombre: 'Luis', documento: '222', titular: true });
        const { personas } = (await pedir('GET', '/api/polizas/1')).datos;
        assert.deepEqual(personas.map((p) => [p.id, p.titular]), [[8, true], [7, false]]);
    });

    await t.test('pagos: aplica subas, sigue desde el último y se puede anular', async () => {
        assert.equal((await pedir('POST', '/api/polizas/1/colillas', { meses: 1, usuario: 'ana' })).estado, 400);
        const primera = await pedir('POST', '/api/polizas/1/colillas', { meses: 2, usuario: 'ana', fecha_desde: '2026-02-01' });
        assert.equal(primera.datos.valor, 44000); // 20.000 + 2 personas x 1.000, por 2 meses
        const segunda = await pedir('POST', '/api/polizas/1/colillas', { meses: 1, usuario: 'ana', total_esperado: 22000 });
        assert.deepEqual([segunda.datos.fecha_desde, segunda.datos.valor], ['2026-04-01', 22000]);
        assert.equal((await pedir('POST', '/api/polizas/1/colillas', { meses: 1, usuario: 'ana', total_esperado: 5 })).estado, 409);
        assert.equal(await saldoActual(), 66000);
        assert.equal((await pedir('DELETE', '/api/polizas/1/colillas/ultima', { usuario: 'ana' })).estado, 200);
        assert.equal(await saldoActual(), 44000);
        assert.equal((await pedir('DELETE', '/api/polizas/1/colillas/ultima', { usuario: 'ana' })).estado, 409);
    });

    await t.test('dos pagos al mismo tiempo no se pisan', async () => {
        await Promise.all([1, 2, 3].map(() => pedir('POST', '/api/polizas/1/colillas', { meses: 1, usuario: 'ana' })));
        const lista = (await pedir('GET', '/api/polizas/1/colillas')).datos;
        assert.deepEqual(lista.map((c) => c.fecha_desde), ['2026-06-01', '2026-05-01', '2026-04-01', '2026-02-01']);
        const movimientos = (await pedir('GET', '/api/liquidacion')).datos.movimientos;
        assert.equal(movimientos.at(-1).saldo, await saldoActual());
    });

    await t.test('crear póliza: titular, subas, límite y duplicados', async () => {
        const datos = { socio: 2, valor_mes: 30000, usuario: 'ana', meses: 3, fecha_desde: '2025-06-01',
            personas: [{ nombre: 'Ana', documento: '5', fecha_nacimiento: '1940-01-01' }, { nombre: 'Eva' }] };
        const creada = await pedir('POST', '/api/polizas', datos);
        assert.equal(creada.datos.colilla.valor, 93000); // 30.000 + 2 x 500, por 3 meses
        assert.equal((await pedir('POST', '/api/polizas', datos)).estado, 409);
        const { personas, poliza } = (await pedir('GET', '/api/polizas/2')).datos;
        assert.deepEqual(personas.map((p) => [p.titular, p.mayor_70]), [[true, true], [false, false]]);
        assert.deepEqual([poliza.suba_2025, poliza.suba_2026], [true, false]);
        const sinPersonas = await pedir('POST', '/api/polizas', { ...datos, socio: 3, personas: [{ nombre: '' }] });
        assert.equal(sinPersonas.estado, 400);
        const lejos = await pedir('POST', '/api/polizas', { ...datos, socio: 3, fecha_desde: undefined, meses: 24 });
        assert.match(lejos.datos.error, /debe terminar antes/);
        assert.equal((await pedir('GET', '/api/polizas/3')).estado, 404);
    });

    await t.test('buscar por socio o por documento, también si está en varias pólizas', async () => {
        await pedir('POST', '/api/polizas/2/personas', { nombre: 'Luis', documento: '222' });
        const lista = (await pedir('GET', '/api/polizas?documento=2.22')).datos;
        assert.deepEqual(lista.map((p) => [p.socio, p.titular]), [[1, 'Luis'], [2, 'Ana']]);
        assert.deepEqual((await pedir('GET', '/api/polizas?socio=2')).datos.map((p) => p.socio), [2]);
        // El documento 5 es de Ana; no existe el socio 5.
        assert.equal((await pedir('GET', '/api/polizas?socio=5')).datos.length, 0);
        assert.equal((await pedir('GET', '/api/polizas?socio=abc')).estado, 400);
    });

    await t.test('facturas y abonos', async () => {
        const antes = await saldoActual();
        const factura = { nombre: 'Rosa', documento: '99', usuario: 'ana', abono: 1000,
            unidades: [{ descripcion: 'Flores', valor_unidad: 2500, cantidad: 2 }] };
        const { datos: f } = await pedir('POST', '/api/facturas', factura);
        assert.deepEqual([f.valor_total, f.restante], [5000, 4000]);
        assert.equal((await pedir('POST', `/api/facturas/${f.id}/abonos`, { valor: 4001, usuario: 'ana' })).estado, 400);
        assert.equal((await pedir('POST', `/api/facturas/${f.id}/abonos`, { valor: 4000, usuario: 'ana' })).estado, 201);
        assert.equal((await pedir('GET', '/api/facturas')).datos.length, 0);
        assert.equal((await pedir('DELETE', `/api/facturas/${f.id}`)).estado, 409);
        assert.equal(await saldoActual(), antes + 5000);
        const sinAbono = await pedir('POST', '/api/facturas', { ...factura, abono: 0 });
        assert.equal((await pedir('DELETE', `/api/facturas/${sinAbono.datos.id}`)).estado, 200);
    });

    await t.test('gastos y liquidación', async () => {
        const antes = await saldoActual();
        const { datos: g } = await pedir('POST', '/api/gastos', { concepto: 'Luz', valor: 3000, responsable: 'jefe2', usuario: 'ana' });
        assert.equal((await pedir('POST', '/api/gastos', { concepto: 'x', valor: 1, responsable: 'otro', usuario: 'ana' })).estado, 400);
        await pedir('PUT', `/api/gastos/${g.id}/revisar`);
        assert.equal((await pedir('GET', '/api/gastos/sin-revisar')).datos.length, 0);
        const { totales, movimientos } = (await pedir('GET', '/api/liquidacion')).datos;
        assert.deepEqual([totales.saldo, totales.jefe1, totales.jefe2], [antes - 3000, antes / 2, antes / 2 - 3000]);
        const ultimo_movimiento = movimientos.at(-1).id;
        const mal = await pedir('POST', '/api/liquidacion', { clave_jefe1: 'uno', clave_jefe2: 'x', ultimo_movimiento });
        assert.equal(mal.estado, 403);
        const claves = { clave_jefe1: 'uno', clave_jefe2: 'dos' };
        assert.equal((await pedir('POST', '/api/liquidacion', { ...claves, ultimo_movimiento: ultimo_movimiento - 1 })).estado, 409);
        assert.equal((await pedir('POST', '/api/liquidacion', { ...claves, ultimo_movimiento })).estado, 200);
        assert.equal(await saldoActual(), 0);
        await pedir('POST', '/api/polizas/1/colillas', { meses: 1, usuario: 'ana' });
        assert.equal((await pedir('GET', '/api/liquidacion')).datos.movimientos[0].saldo, 22000);
    });
});
