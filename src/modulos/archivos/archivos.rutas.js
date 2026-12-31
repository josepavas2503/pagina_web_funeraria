const { Router } = require('express');
const { ListObjectsV2Command, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const s3 = require('../../config/s3');
const { env } = require('../../config/env');
const { ruta, ErrorNegocio } = require('../../compartido/errores');

const CARPETAS = ['polizas', 'colillas'];

async function listarPdf(carpeta) {
    if (!CARPETAS.includes(carpeta)) throw new ErrorNegocio('Esa carpeta no existe.', 404);
    if (!env.s3.bucket) throw new ErrorNegocio('El bucket de archivos no está configurado.', 503);

    const prefijo = `${carpeta}/`;
    const objetos = [];
    let ContinuationToken;
    do { // cada respuesta trae máximo 1000 archivos
        const pagina = await s3.send(new ListObjectsV2Command({ Bucket: env.s3.bucket, Prefix: prefijo, ContinuationToken }));
        objetos.push(...(pagina.Contents || []));
        ContinuationToken = pagina.IsTruncated ? pagina.NextContinuationToken : undefined;
    } while (ContinuationToken);

    return Promise.all(objetos.filter((o) => /\.pdf$/i.test(o.Key)).map(async (o) => ({
        nombre: o.Key.slice(prefijo.length),
        url: await getSignedUrl(s3, new GetObjectCommand({
            Bucket: env.s3.bucket, Key: o.Key, ResponseContentType: 'application/pdf',
        }), { expiresIn: 3600 }),
    })));
}

const r = Router();
r.get('/archivos/:carpeta', ruta(async (req, res) => res.json(await listarPdf(req.params.carpeta))));
module.exports = r;
