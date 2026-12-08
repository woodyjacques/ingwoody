import { MigrationInterface, QueryRunner } from 'typeorm';

/** Revisión de perfiles por IA (juniors y empresas): estado, nota, correcciones, quién revisó y huella del contenido. */
export class ProfileReviews1797600000000 implements MigrationInterface {
  name = 'ProfileReviews1797600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['junior_profiles', 'companies']) {
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD \`reviewStatus\` enum ('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending'`);
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD \`reviewNote\` varchar(500) NULL`);
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD \`reviewIssues\` text NULL`);
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD \`reviewedBy\` varchar(10) NULL`);
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD \`reviewedAt\` datetime NULL`);
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD \`reviewHash\` varchar(64) NULL`);
      await queryRunner.query(`CREATE INDEX \`IDX_${table}_reviewStatus\` ON \`${table}\` (\`reviewStatus\`)`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['companies', 'junior_profiles']) {
      await queryRunner.query(`DROP INDEX \`IDX_${table}_reviewStatus\` ON \`${table}\``);
      for (const col of ['reviewHash', 'reviewedAt', 'reviewedBy', 'reviewIssues', 'reviewNote', 'reviewStatus']) {
        await queryRunner.query(`ALTER TABLE \`${table}\` DROP COLUMN \`${col}\``);
      }
    }
  }
}
