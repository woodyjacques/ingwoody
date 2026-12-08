import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Créditos para juniors (postularse cuesta 1), créditos de bienvenida al verificar el correo
 * y señales de cuentas duplicadas. El libro mayor y las compras pasan a tener dueño empresa O junior.
 */
export class JuniorCredits1797800000000 implements MigrationInterface {
  name = 'JuniorCredits1797800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`junior_profiles\` ADD \`credits\` int NOT NULL DEFAULT 0`);

    await queryRunner.query(`ALTER TABLE \`credit_transactions\` MODIFY \`companyId\` int NULL`);
    await queryRunner.query(`ALTER TABLE \`credit_transactions\` ADD \`juniorId\` int NULL`);
    await queryRunner.query(`CREATE INDEX \`IDX_credit_transactions_junior\` ON \`credit_transactions\` (\`juniorId\`)`);
    await queryRunner.query(`ALTER TABLE \`credit_transactions\` MODIFY \`reason\` enum ('purchase', 'contact', 'refund', 'admin', 'welcome', 'application') NOT NULL`);

    await queryRunner.query(`ALTER TABLE \`credit_orders\` MODIFY \`companyId\` int NULL`);
    await queryRunner.query(`ALTER TABLE \`credit_orders\` ADD \`juniorId\` int NULL`);
    await queryRunner.query(`CREATE INDEX \`IDX_credit_orders_junior\` ON \`credit_orders\` (\`juniorId\`)`);
    await queryRunner.query(`ALTER TABLE \`credit_orders\` ADD CONSTRAINT \`FK_credit_orders_junior\` FOREIGN KEY (\`juniorId\`) REFERENCES \`junior_profiles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);

    await queryRunner.query(`ALTER TABLE \`users\` ADD \`signupIpHash\` varchar(64) NULL`);
    await queryRunner.query(`ALTER TABLE \`users\` ADD \`welcomeCreditsAt\` datetime NULL`);
    await queryRunner.query(`ALTER TABLE \`users\` ADD \`duplicateFlags\` text NULL`);
    await queryRunner.query(`ALTER TABLE \`users\` ADD \`duplicateClearedAt\` datetime NULL`);
    await queryRunner.query(`CREATE INDEX \`IDX_users_signupIpHash\` ON \`users\` (\`signupIpHash\`)`);

    await queryRunner.query(`ALTER TABLE \`job_applications\` MODIFY \`status\` enum ('sent', 'accepted', 'rejected', 'no_response') NOT NULL DEFAULT 'sent'`);
    await queryRunner.query(`ALTER TABLE \`job_applications\` ADD \`expiresAt\` datetime NULL`);
    await queryRunner.query(`ALTER TABLE \`job_applications\` ADD \`refunded\` tinyint NOT NULL DEFAULT 0`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`job_applications\` DROP COLUMN \`refunded\``);
    await queryRunner.query(`ALTER TABLE \`job_applications\` DROP COLUMN \`expiresAt\``);
    await queryRunner.query(`ALTER TABLE \`job_applications\` MODIFY \`status\` enum ('sent', 'accepted', 'rejected') NOT NULL DEFAULT 'sent'`);
    await queryRunner.query(`DROP INDEX \`IDX_users_signupIpHash\` ON \`users\``);
    for (const col of ['duplicateClearedAt', 'duplicateFlags', 'welcomeCreditsAt', 'signupIpHash']) await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`${col}\``);
    await queryRunner.query(`ALTER TABLE \`credit_orders\` DROP FOREIGN KEY \`FK_credit_orders_junior\``);
    await queryRunner.query(`DROP INDEX \`IDX_credit_orders_junior\` ON \`credit_orders\``);
    await queryRunner.query(`ALTER TABLE \`credit_orders\` DROP COLUMN \`juniorId\``);
    await queryRunner.query(`ALTER TABLE \`credit_orders\` MODIFY \`companyId\` int NOT NULL`);
    await queryRunner.query(`ALTER TABLE \`credit_transactions\` MODIFY \`reason\` enum ('purchase', 'contact', 'refund', 'admin') NOT NULL`);
    await queryRunner.query(`DROP INDEX \`IDX_credit_transactions_junior\` ON \`credit_transactions\``);
    await queryRunner.query(`ALTER TABLE \`credit_transactions\` DROP COLUMN \`juniorId\``);
    await queryRunner.query(`ALTER TABLE \`credit_transactions\` MODIFY \`companyId\` int NOT NULL`);
    await queryRunner.query(`ALTER TABLE \`junior_profiles\` DROP COLUMN \`credits\``);
  }
}
