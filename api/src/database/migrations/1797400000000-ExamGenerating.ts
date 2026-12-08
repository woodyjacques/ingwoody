import { MigrationInterface, QueryRunner } from 'typeorm';

/** Las preguntas se generan en streaming: el examen arranca con la primera mientras llegan las demás. */
export class ExamGenerating1797400000000 implements MigrationInterface {
  name = 'ExamGenerating1797400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`exams\` ADD \`generating\` tinyint NOT NULL DEFAULT 0`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`exams\` DROP COLUMN \`generating\``);
  }
}
