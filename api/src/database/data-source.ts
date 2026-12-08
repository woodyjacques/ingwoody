import 'dotenv/config';
import { join } from 'path';
import { DataSource, DataSourceOptions } from 'typeorm';

/**
 * Conexión única a MySQL (Clever Cloud) usada por la app y por la CLI de TypeORM.
 * Las migraciones corren solas al arrancar (migrationsRun) para que un deploy nuevo
 * siempre deje el esquema al día sin pasos manuales.
 */
export const typeOrmOptions: DataSourceOptions = {
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [join(__dirname, '..', '**', '*.entity{.ts,.js}')],
  migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
  migrationsRun: process.env.DB_MIGRATIONS_RUN !== 'false',
  synchronize: false,
  timezone: 'Z',
  charset: 'utf8mb4',
  // Clever Cloud MySQL 8.4 exige conexión cifrada (caching_sha2_password).
  ssl: { rejectUnauthorized: false },
  connectTimeout: 60_000,
  maxQueryExecutionTime: 3000,
  logging: ['error', 'warn'],
  extra: {
    // El plan DEV de Clever Cloud permite 5 conexiones en total (compartidas entre local y producción).
    connectionLimit: Number(process.env.DB_POOL_SIZE) || 2,
    // Soltar las conexiones ociosas rápido: así local y producción no se quitan el cupo entre sí.
    maxIdle: 1,
    idleTimeout: 10_000,
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
  },
};

export default new DataSource(typeOrmOptions);
