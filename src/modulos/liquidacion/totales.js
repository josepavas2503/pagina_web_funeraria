// Lo que entra se reparte por mitades. El gasto de la funeraria lo pagan entre los dos,
// y el gasto de cada jefe sale solo de su parte.
function calcularTotales(movimientos, gastos) {
    const suma = (lista) => lista.reduce((total, x) => total + Number(x.valor), 0);
    const gastosDe = (responsable) => suma(gastos.filter((g) => g.responsable === responsable));

    const saldo = suma(movimientos); // los gastos ya vienen restados
    const gastosJefe1 = gastosDe('jefe1');
    const gastosJefe2 = gastosDe('jefe2');
    const mitad = (saldo + gastosJefe1 + gastosJefe2) / 2;
    return {
        saldo,
        gastos_funeraria: gastosDe('funeraria'), gastos_jefe1: gastosJefe1, gastos_jefe2: gastosJefe2,
        jefe1: mitad - gastosJefe1, jefe2: mitad - gastosJefe2,
    };
}

module.exports = { calcularTotales };
