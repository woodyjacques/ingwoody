import { MigrationInterface, QueryRunner } from 'typeorm';

/** Perfil de empresa: logo y descripción corta. */
export class CompanyProfile1797500000000 implements MigrationInterface {
  name = 'CompanyProfile1797500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`companies\` ADD \`logoKey\` varchar(255) NULL`);
    await queryRunner.query(`ALTER TABLE \`companies\` ADD \`about\` text NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`companies\` DROP COLUMN \`about\``);
    await queryRunner.query(`ALTER TABLE \`companies\` DROP COLUMN \`logoKey\``);
  }
}
