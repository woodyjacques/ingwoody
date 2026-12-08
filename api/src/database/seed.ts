import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import dataSource from './data-source';
import { User, UserRole } from '../users/entities/user.entity';
import { CreditPackage } from '../credits/entities/credit-package.entity';
import { DEFAULT_PACKAGES } from '../credits/credits.service';

/** Crea el admin (ADMIN_EMAIL / ADMIN_PASSWORD) y los paquetes de créditos si no existen. Se puede correr las veces que haga falta. */
export async function seed(ds = dataSource) {
  const users = ds.getRepository(User);
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (email && password) {
    // passwordHash tiene select:false en la entidad: hay que pedirlo explícitamente para poder compararlo.
    const existing = await users.createQueryBuilder('u').addSelect('u.passwordHash').where('u.email = :email', { email }).getOne();
    if (!existing) {
      await users.save(users.create({ email, passwordHash: await bcrypt.hash(password, 10), role: UserRole.ADMIN, isVerified: true }));
      console.log(`✔ Admin creado: ${email}`);
    } else if (existing.role !== UserRole.ADMIN) {
      existing.role = UserRole.ADMIN;
      existing.isVerified = true;
      await users.save(existing);
      console.log(`✔ ${email} ahora es admin`);
    } else {
      // Mantiene la clave del admin sincronizada con ADMIN_PASSWORD del .env (útil si se cambió o se olvidó).
      if (!(await bcrypt.compare(password, existing.passwordHash))) {
        existing.passwordHash = await bcrypt.hash(password, 10);
        existing.isVerified = true;
        await users.save(existing);
        console.log(`✔ Clave del admin ${email} actualizada a la del .env`);
      } else {
        console.log(`· Admin ya existe: ${email}`);
      }
    }
  } else {
    console.log('· ADMIN_EMAIL / ADMIN_PASSWORD vacíos: no se creó admin');
  }
  const packages = ds.getRepository(CreditPackage);
  if ((await packages.count()) === 0) {
    await packages.save(DEFAULT_PACKAGES.map((p) => packages.create(p)));
    console.log('✔ Paquetes de créditos creados (1 · 5 · 15)');
  } else {
    console.log('· Paquetes ya existen');
  }
}

if (require.main === module) {
  dataSource
    .initialize()
    .then(async (ds) => {
      await ds.runMigrations();
      await seed(ds);
      await ds.destroy();
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
