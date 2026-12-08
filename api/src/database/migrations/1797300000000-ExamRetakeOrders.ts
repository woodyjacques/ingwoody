import { MigrationInterface, QueryRunner } from 'typeorm';

/** Pedidos (PayPal) para repetir el examen sin esperar. */
export class ExamRetakeOrders1797300000000 implements MigrationInterface {
  name = 'ExamRetakeOrders1797300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`exam_retake_orders\` (\`id\` int NOT NULL AUTO_INCREMENT, \`juniorId\` int NOT NULL, \`amountUsd\` decimal(10,2) NOT NULL, \`status\` enum ('pending', 'paid', 'cancelled') NOT NULL DEFAULT 'pending', \`reference\` varchar(30) NULL, \`paypalOrderId\` varchar(64) NULL, \`paypalCaptureId\` varchar(64) NULL, \`paidAt\` datetime NULL, \`note\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_exam_retake_junior\` (\`juniorId\`), INDEX \`IDX_exam_retake_status\` (\`status\`), INDEX \`IDX_exam_retake_paypal\` (\`paypalOrderId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(`ALTER TABLE \`exam_retake_orders\` ADD CONSTRAINT \`FK_exam_retake_junior\` FOREIGN KEY (\`juniorId\`) REFERENCES \`junior_profiles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`exam_retake_orders\` DROP FOREIGN KEY \`FK_exam_retake_junior\``);
    await queryRunner.query(`DROP TABLE \`exam_retake_orders\``);
  }
}
