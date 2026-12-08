import { MigrationInterface, QueryRunner } from 'typeorm';

/** Vacantes de empresas (revisadas por IA) y postulaciones de juniors. */
export class Jobs1797700000000 implements MigrationInterface {
  name = 'Jobs1797700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`jobs\` (\`id\` int NOT NULL AUTO_INCREMENT, \`companyId\` int NOT NULL, \`slug\` varchar(100) NOT NULL, \`title\` varchar(120) NOT NULL, \`description\` text NOT NULL, \`stack\` text NOT NULL, \`modality\` enum ('remote', 'hybrid', 'onsite') NOT NULL, \`type\` enum ('full_time', 'part_time', 'internship', 'freelance') NOT NULL, \`country\` varchar(60) NULL, \`city\` varchar(80) NULL, \`salaryMin\` int NULL, \`salaryMax\` int NULL, \`salaryCurrency\` varchar(3) NOT NULL DEFAULT 'USD', \`status\` enum ('open', 'closed') NOT NULL DEFAULT 'open', \`closedAt\` datetime NULL, \`reviewStatus\` enum ('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending', \`reviewNote\` varchar(500) NULL, \`reviewIssues\` text NULL, \`reviewedBy\` varchar(10) NULL, \`reviewedAt\` datetime NULL, \`reviewHash\` varchar(64) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_jobs_slug\` (\`slug\`), INDEX \`IDX_jobs_company\` (\`companyId\`), INDEX \`IDX_jobs_status\` (\`status\`), INDEX \`IDX_jobs_reviewStatus\` (\`reviewStatus\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(`ALTER TABLE \`jobs\` ADD CONSTRAINT \`FK_jobs_company\` FOREIGN KEY (\`companyId\`) REFERENCES \`companies\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(
      `CREATE TABLE \`job_applications\` (\`id\` int NOT NULL AUTO_INCREMENT, \`jobId\` int NOT NULL, \`juniorId\` int NOT NULL, \`message\` text NOT NULL, \`status\` enum ('sent', 'accepted', 'rejected') NOT NULL DEFAULT 'sent', \`contactId\` int NULL, \`respondedAt\` datetime NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_job_applications_job_junior\` (\`jobId\`, \`juniorId\`), INDEX \`IDX_job_applications_junior\` (\`juniorId\`), INDEX \`IDX_job_applications_status\` (\`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(`ALTER TABLE \`job_applications\` ADD CONSTRAINT \`FK_job_applications_job\` FOREIGN KEY (\`jobId\`) REFERENCES \`jobs\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE \`job_applications\` ADD CONSTRAINT \`FK_job_applications_junior\` FOREIGN KEY (\`juniorId\`) REFERENCES \`junior_profiles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`job_applications\` DROP FOREIGN KEY \`FK_job_applications_junior\``);
    await queryRunner.query(`ALTER TABLE \`job_applications\` DROP FOREIGN KEY \`FK_job_applications_job\``);
    await queryRunner.query(`DROP TABLE \`job_applications\``);
    await queryRunner.query(`ALTER TABLE \`jobs\` DROP FOREIGN KEY \`FK_jobs_company\``);
    await queryRunner.query(`DROP TABLE \`jobs\``);
  }
}
