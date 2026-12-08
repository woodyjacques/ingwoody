import { MigrationInterface, QueryRunner } from 'typeorm';

/** Espera entre exámenes configurable: general (settings) e individual (columnas en el perfil). */
export class ExamCooldownPolicy1797200000000 implements MigrationInterface {
  name = 'ExamCooldownPolicy1797200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`junior_profiles\` ADD \`examCooldownDays\` int NULL, ADD \`examRetakeAt\` datetime NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`junior_profiles\` DROP COLUMN \`examCooldownDays\`, DROP COLUMN \`examRetakeAt\``);
  }
}
