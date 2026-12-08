import { MigrationInterface, QueryRunner } from 'typeorm';

/** Paquetes de créditos separados por público: empresas (contactos) y juniors (postulaciones, más baratos). */
export class PackageAudience1797900000000 implements MigrationInterface {
  name = 'PackageAudience1797900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`credit_packages\` ADD \`audience\` enum ('company', 'junior') NOT NULL DEFAULT 'company'`);
    await queryRunner.query(`CREATE INDEX \`IDX_credit_packages_audience\` ON \`credit_packages\` (\`audience\`)`);
    const existing = await queryRunner.query(`SELECT COUNT(*) AS n FROM \`credit_packages\` WHERE \`audience\` = 'junior'`);
    if (Number(existing?.[0]?.n || 0) === 0) {
      await queryRunner.query(
        `INSERT INTO \`credit_packages\` (\`name\`, \`credits\`, \`priceUsd\`, \`isActive\`, \`sortOrder\`, \`audience\`) VALUES ('1 postulación', 1, 3.00, 1, 1, 'junior'), ('5 postulaciones', 5, 10.00, 1, 2, 'junior'), ('15 postulaciones', 15, 25.00, 1, 3, 'junior')`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM \`credit_packages\` WHERE \`audience\` = 'junior'`);
    await queryRunner.query(`DROP INDEX \`IDX_credit_packages_audience\` ON \`credit_packages\``);
    await queryRunner.query(`ALTER TABLE \`credit_packages\` DROP COLUMN \`audience\``);
  }
}
