// Único lugar donde se leen las variables de entorno. Ninguna clave va escrita en el código.
const e = process.env;

const env = {
    puerto: Number(e.PORT) || 3000,
    databaseUrl: e.DATABASE_URL,
    databaseSsl: e.DATABASE_SSL !== 'false', // Railway usa SSL; en local se puede apagar
    s3: {
        // Se aceptan los nombres que pone Railway y los que usaba la versión anterior.
        bucket: e.AWS_S3_BUCKET_NAME || e.BUCKET_NAME,
        endpoint: e.AWS_ENDPOINT_URL || e.S3_ENDPOINT || 'https://t3.storageapi.dev',
        region: e.AWS_DEFAULT_REGION || e.AWS_REGION || 'auto',
        accessKeyId: e.AWS_ACCESS_KEY_ID,
        secretAccessKey: e.AWS_SECRET_ACCESS_KEY,
    },
    // La liquidación exige las dos claves, una por cada jefe.
    clavesLiquidacion: [e.CLAVE_LIQUIDACION_JEFE1, e.CLAVE_LIQUIDACION_JEFE2],
};

module.exports = { env };
