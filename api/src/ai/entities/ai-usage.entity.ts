import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type AiPurpose = 'questions' | 'grade' | 'cv' | 'review' | 'other';

/** Registro de cada llamada a la IA con su costo estimado, para controlar el gasto. */
@Entity('ai_usage')
export class AiUsage {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int', nullable: true })
  userId: number | null;

  @Column({ type: 'varchar', length: 20 })
  purpose: AiPurpose;

  @Column({ type: 'varchar', length: 60 })
  model: string;

  @Column({ type: 'int' })
  inputTokens: number;

  @Column({ type: 'int' })
  outputTokens: number;

  @Column({ type: 'decimal', precision: 10, scale: 6 })
  costUsd: string;

  @Column({ type: 'int' })
  durationMs: number;

  @Column({ type: 'boolean', default: true })
  ok: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  error: string | null;

  @Index()
  @CreateDateColumn()
  createdAt: Date;
}
