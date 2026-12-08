import { MigrationInterface, QueryRunner } from 'typeorm';

/** El examen pasa de respuestas habladas (audio + transcripción + rúbrica IA) a selección múltiple corregida en el servidor. */
export class ExamMultipleChoice1797100000000 implements MigrationInterface {
  name = 'ExamMultipleChoice1797100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`exam_answers\` DROP COLUMN \`transcript\`, DROP COLUMN \`audioKey\`, DROP COLUMN \`rubric\`, DROP COLUMN \`isHighlight\``);
    await queryRunner.query(`ALTER TABLE \`exam_answers\` ADD \`choice\` int NULL, ADD \`isCorrect\` tinyint NULL`);
    await queryRunner.query(`ALTER TABLE \`junior_profiles\` DROP COLUMN \`highlightClipKey\`, DROP COLUMN \`highlightTranscript\``);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`junior_profiles\` ADD \`highlightClipKey\` varchar(255) NULL, ADD \`highlightTranscript\` text NULL`);
    await queryRunner.query(`ALTER TABLE \`exam_answers\` DROP COLUMN \`choice\`, DROP COLUMN \`isCorrect\``);
    await queryRunner.query(`ALTER TABLE \`exam_answers\` ADD \`transcript\` text NULL, ADD \`audioKey\` varchar(255) NULL, ADD \`rubric\` text NULL, ADD \`isHighlight\` tinyint NOT NULL DEFAULT 0`);
  }
}
