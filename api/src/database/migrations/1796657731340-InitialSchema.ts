import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796657731340 implements MigrationInterface {
    name = 'InitialSchema1796657731340'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`junior_profiles\` (\`id\` int NOT NULL AUTO_INCREMENT, \`userId\` int NOT NULL, \`fullName\` varchar(120) NOT NULL, \`slug\` varchar(64) NOT NULL, \`photoKey\` varchar(255) NULL, \`country\` varchar(60) NOT NULL, \`city\` varchar(80) NULL, \`stack\` text NOT NULL, \`stackOther\` varchar(255) NULL, \`githubUrl\` varchar(255) NULL, \`linkedinUrl\` varchar(255) NULL, \`bio\` text NULL, \`cvKey\` varchar(255) NULL, \`cvSummary\` text NULL, \`birthDate\` date NOT NULL, \`speaksSpanish\` tinyint NOT NULL DEFAULT 1, \`isPublic\` tinyint NOT NULL DEFAULT 1, \`viewsCount\` int NOT NULL DEFAULT '0', \`score\` int NULL, \`level\` enum ('inicial', 'en_desarrollo', 'solido', 'destacado') NULL, \`highlightClipKey\` varchar(255) NULL, \`highlightTranscript\` text NULL, \`lastExamAt\` datetime NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_74ad8b0e3e9b1def71f79c463e\` (\`slug\`), INDEX \`IDX_a76a9124622dd94f2da3b4ab03\` (\`country\`), INDEX \`IDX_2352fcd47079898df16f726859\` (\`score\`), INDEX \`IDX_e1a28eaa79598403bb363aad1a\` (\`level\`), UNIQUE INDEX \`REL_d696a9bab9cada843427260a5b\` (\`userId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`companies\` (\`id\` int NOT NULL AUTO_INCREMENT, \`userId\` int NOT NULL, \`name\` varchar(120) NOT NULL, \`country\` varchar(60) NOT NULL, \`website\` varchar(255) NULL, \`size\` varchar(20) NOT NULL, \`contactName\` varchar(80) NOT NULL, \`credits\` int NOT NULL DEFAULT '0', \`lastSearch\` text NULL, \`zeroCreditsEmailAt\` datetime NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`REL_6d64e8c7527a9e4af83cc66cbf\` (\`userId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`users\` (\`id\` int NOT NULL AUTO_INCREMENT, \`email\` varchar(190) NOT NULL, \`passwordHash\` varchar(255) NOT NULL, \`role\` enum ('junior', 'company', 'admin') NOT NULL, \`status\` enum ('active', 'suspended') NOT NULL DEFAULT 'active', \`suspendedReason\` varchar(255) NULL, \`isVerified\` tinyint NOT NULL DEFAULT 0, \`verificationToken\` varchar(64) NULL, \`verificationExpires\` datetime NULL, \`resetToken\` varchar(64) NULL, \`resetExpires\` datetime NULL, \`lastLoginAt\` datetime NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_945333aaddfc5b9021b2ee94d5\` (\`verificationToken\`), INDEX \`IDX_a4bfb41ec19ba07b20d6e1ed02\` (\`resetToken\`), UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`profile_views\` (\`id\` int NOT NULL AUTO_INCREMENT, \`profileId\` int NOT NULL, \`companyId\` int NULL, \`ipHash\` varchar(64) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_2e7838fdbb1ef139601813ecd3\` (\`profileId\`), INDEX \`IDX_1c47f4b02bd21d416dc15b4c4e\` (\`profileId\`, \`companyId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`settings\` (\`key\` varchar(100) NOT NULL, \`value\` text NOT NULL, \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`key\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`exams\` (\`id\` int NOT NULL AUTO_INCREMENT, \`juniorId\` int NOT NULL, \`status\` enum ('in_progress', 'submitted', 'graded', 'expired', 'failed') NOT NULL DEFAULT 'in_progress', \`questions\` text NOT NULL, \`secondsPerQuestion\` int NOT NULL DEFAULT '90', \`startedAt\` datetime NOT NULL, \`submittedAt\` datetime NULL, \`score\` int NULL, \`level\` enum ('inicial', 'en_desarrollo', 'solido', 'destacado') NULL, \`feedback\` text NULL, \`tabSwitches\` int NOT NULL DEFAULT '0', \`flags\` text NULL, \`error\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_e60a2de16ec0f041a6aeaf97e4\` (\`juniorId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`exam_answers\` (\`id\` int NOT NULL AUTO_INCREMENT, \`examId\` int NOT NULL, \`idx\` int NOT NULL, \`topic\` varchar(60) NOT NULL, \`question\` text NOT NULL, \`servedAt\` datetime NULL, \`answeredAt\` datetime NULL, \`transcript\` text NULL, \`audioKey\` varchar(255) NULL, \`durationSec\` int NULL, \`score\` int NULL, \`rubric\` text NULL, \`feedback\` text NULL, \`isHighlight\` tinyint NOT NULL DEFAULT 0, \`timedOut\` tinyint NOT NULL DEFAULT 0, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_61c918921ce8c469a75efe04b1\` (\`examId\`, \`idx\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`credit_transactions\` (\`id\` int NOT NULL AUTO_INCREMENT, \`companyId\` int NOT NULL, \`delta\` int NOT NULL, \`balanceAfter\` int NOT NULL, \`reason\` enum ('purchase', 'contact', 'refund', 'admin') NOT NULL, \`refId\` int NULL, \`note\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_7dac6228e3afc189e77570d148\` (\`companyId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`credit_packages\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(60) NOT NULL, \`credits\` int NOT NULL, \`priceUsd\` decimal(10,2) NOT NULL, \`isActive\` tinyint NOT NULL DEFAULT 1, \`sortOrder\` int NOT NULL DEFAULT '0', PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`credit_orders\` (\`id\` int NOT NULL AUTO_INCREMENT, \`companyId\` int NOT NULL, \`packageId\` int NULL, \`packageName\` varchar(60) NOT NULL, \`credits\` int NOT NULL, \`amountUsd\` decimal(10,2) NOT NULL, \`method\` enum ('paypal', 'manual') NOT NULL, \`status\` enum ('pending', 'paid', 'cancelled') NOT NULL DEFAULT 'pending', \`reference\` varchar(30) NULL, \`paypalOrderId\` varchar(64) NULL, \`paypalCaptureId\` varchar(64) NULL, \`paidAt\` datetime NULL, \`approvedByUserId\` int NULL, \`note\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_1714997e718954cb61f69f54e1\` (\`companyId\`), INDEX \`IDX_5da0c793a76497aeadfb9d74ce\` (\`status\`), INDEX \`IDX_81438c38b6bde2a811ecf31c1b\` (\`paypalOrderId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`contacts\` (\`id\` int NOT NULL AUTO_INCREMENT, \`companyId\` int NOT NULL, \`juniorId\` int NOT NULL, \`message\` text NOT NULL, \`status\` enum ('sent', 'accepted', 'rejected', 'no_response') NOT NULL DEFAULT 'sent', \`token\` varchar(64) NOT NULL, \`expiresAt\` datetime NOT NULL, \`reminderSentAt\` datetime NULL, \`respondedAt\` datetime NULL, \`refunded\` tinyint NOT NULL DEFAULT 0, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_f4809f4f9ad4a220959788def4\` (\`companyId\`), INDEX \`IDX_7e515900f58c82897f4282c25c\` (\`juniorId\`), INDEX \`IDX_bda5fb302cdf47f47aceb3c100\` (\`status\`), UNIQUE INDEX \`IDX_9c7891d58924351c69f912a9ff\` (\`token\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`saved_candidates\` (\`id\` int NOT NULL AUTO_INCREMENT, \`companyId\` int NOT NULL, \`juniorId\` int NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_15e7d125a14c257287bfcf4a66\` (\`companyId\`, \`juniorId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`ai_usage\` (\`id\` int NOT NULL AUTO_INCREMENT, \`userId\` int NULL, \`purpose\` varchar(20) NOT NULL, \`model\` varchar(60) NOT NULL, \`inputTokens\` int NOT NULL, \`outputTokens\` int NOT NULL, \`costUsd\` decimal(10,6) NOT NULL, \`durationMs\` int NOT NULL, \`ok\` tinyint NOT NULL DEFAULT 1, \`error\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_78dc7868aa4f86176b5b7c4395\` (\`userId\`), INDEX \`IDX_742c55fac9cac45eee16151ef1\` (\`createdAt\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`junior_profiles\` ADD CONSTRAINT \`FK_d696a9bab9cada843427260a5b9\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`companies\` ADD CONSTRAINT \`FK_6d64e8c7527a9e4af83cc66cbf7\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`exams\` ADD CONSTRAINT \`FK_e60a2de16ec0f041a6aeaf97e4a\` FOREIGN KEY (\`juniorId\`) REFERENCES \`junior_profiles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`exam_answers\` ADD CONSTRAINT \`FK_932744181015b74bc5688b01bbd\` FOREIGN KEY (\`examId\`) REFERENCES \`exams\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`credit_orders\` ADD CONSTRAINT \`FK_1714997e718954cb61f69f54e19\` FOREIGN KEY (\`companyId\`) REFERENCES \`companies\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`contacts\` ADD CONSTRAINT \`FK_f4809f4f9ad4a220959788def42\` FOREIGN KEY (\`companyId\`) REFERENCES \`companies\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`contacts\` ADD CONSTRAINT \`FK_7e515900f58c82897f4282c25c1\` FOREIGN KEY (\`juniorId\`) REFERENCES \`junior_profiles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`contacts\` DROP FOREIGN KEY \`FK_7e515900f58c82897f4282c25c1\``);
        await queryRunner.query(`ALTER TABLE \`contacts\` DROP FOREIGN KEY \`FK_f4809f4f9ad4a220959788def42\``);
        await queryRunner.query(`ALTER TABLE \`credit_orders\` DROP FOREIGN KEY \`FK_1714997e718954cb61f69f54e19\``);
        await queryRunner.query(`ALTER TABLE \`exam_answers\` DROP FOREIGN KEY \`FK_932744181015b74bc5688b01bbd\``);
        await queryRunner.query(`ALTER TABLE \`exams\` DROP FOREIGN KEY \`FK_e60a2de16ec0f041a6aeaf97e4a\``);
        await queryRunner.query(`ALTER TABLE \`companies\` DROP FOREIGN KEY \`FK_6d64e8c7527a9e4af83cc66cbf7\``);
        await queryRunner.query(`ALTER TABLE \`junior_profiles\` DROP FOREIGN KEY \`FK_d696a9bab9cada843427260a5b9\``);
        await queryRunner.query(`DROP INDEX \`IDX_742c55fac9cac45eee16151ef1\` ON \`ai_usage\``);
        await queryRunner.query(`DROP INDEX \`IDX_78dc7868aa4f86176b5b7c4395\` ON \`ai_usage\``);
        await queryRunner.query(`DROP TABLE \`ai_usage\``);
        await queryRunner.query(`DROP INDEX \`IDX_15e7d125a14c257287bfcf4a66\` ON \`saved_candidates\``);
        await queryRunner.query(`DROP TABLE \`saved_candidates\``);
        await queryRunner.query(`DROP INDEX \`IDX_9c7891d58924351c69f912a9ff\` ON \`contacts\``);
        await queryRunner.query(`DROP INDEX \`IDX_bda5fb302cdf47f47aceb3c100\` ON \`contacts\``);
        await queryRunner.query(`DROP INDEX \`IDX_7e515900f58c82897f4282c25c\` ON \`contacts\``);
        await queryRunner.query(`DROP INDEX \`IDX_f4809f4f9ad4a220959788def4\` ON \`contacts\``);
        await queryRunner.query(`DROP TABLE \`contacts\``);
        await queryRunner.query(`DROP INDEX \`IDX_81438c38b6bde2a811ecf31c1b\` ON \`credit_orders\``);
        await queryRunner.query(`DROP INDEX \`IDX_5da0c793a76497aeadfb9d74ce\` ON \`credit_orders\``);
        await queryRunner.query(`DROP INDEX \`IDX_1714997e718954cb61f69f54e1\` ON \`credit_orders\``);
        await queryRunner.query(`DROP TABLE \`credit_orders\``);
        await queryRunner.query(`DROP TABLE \`credit_packages\``);
        await queryRunner.query(`DROP INDEX \`IDX_7dac6228e3afc189e77570d148\` ON \`credit_transactions\``);
        await queryRunner.query(`DROP TABLE \`credit_transactions\``);
        await queryRunner.query(`DROP INDEX \`IDX_61c918921ce8c469a75efe04b1\` ON \`exam_answers\``);
        await queryRunner.query(`DROP TABLE \`exam_answers\``);
        await queryRunner.query(`DROP INDEX \`IDX_e60a2de16ec0f041a6aeaf97e4\` ON \`exams\``);
        await queryRunner.query(`DROP TABLE \`exams\``);
        await queryRunner.query(`DROP TABLE \`settings\``);
        await queryRunner.query(`DROP INDEX \`IDX_1c47f4b02bd21d416dc15b4c4e\` ON \`profile_views\``);
        await queryRunner.query(`DROP INDEX \`IDX_2e7838fdbb1ef139601813ecd3\` ON \`profile_views\``);
        await queryRunner.query(`DROP TABLE \`profile_views\``);
        await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_a4bfb41ec19ba07b20d6e1ed02\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_945333aaddfc5b9021b2ee94d5\` ON \`users\``);
        await queryRunner.query(`DROP TABLE \`users\``);
        await queryRunner.query(`DROP INDEX \`REL_6d64e8c7527a9e4af83cc66cbf\` ON \`companies\``);
        await queryRunner.query(`DROP TABLE \`companies\``);
        await queryRunner.query(`DROP INDEX \`REL_d696a9bab9cada843427260a5b\` ON \`junior_profiles\``);
        await queryRunner.query(`DROP INDEX \`IDX_e1a28eaa79598403bb363aad1a\` ON \`junior_profiles\``);
        await queryRunner.query(`DROP INDEX \`IDX_2352fcd47079898df16f726859\` ON \`junior_profiles\``);
        await queryRunner.query(`DROP INDEX \`IDX_a76a9124622dd94f2da3b4ab03\` ON \`junior_profiles\``);
        await queryRunner.query(`DROP INDEX \`IDX_74ad8b0e3e9b1def71f79c463e\` ON \`junior_profiles\``);
        await queryRunner.query(`DROP TABLE \`junior_profiles\``);
    }

}
