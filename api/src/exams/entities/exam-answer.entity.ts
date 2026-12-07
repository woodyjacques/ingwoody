import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Exam } from './exam.entity';

export interface Rubric {
  correctitud: number;
  claridad: number;
  profundidad: number;
}

@Entity('exam_answers')
@Index(['examId', 'idx'], { unique: true })
export class ExamAnswer {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  examId: number;

  @ManyToOne(() => Exam, (e) => e.answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'examId' })
  exam: Exam;

  @Column({ type: 'int' })
  idx: number;

  @Column({ type: 'varchar', length: 60 })
  topic: string;

  @Column({ type: 'text' })
  question: string;

  /** Momento en que el servidor entregó la pregunta (para validar el tiempo límite). */
  @Column({ type: 'datetime', nullable: true })
  servedAt: Date | null;

  @Column({ type: 'datetime', nullable: true })
  answeredAt: Date | null;

  @Column({ type: 'text', nullable: true })
  transcript: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  audioKey: string | null;

  @Column({ type: 'int', nullable: true })
  durationSec: number | null;

  @Column({ type: 'int', nullable: true })
  score: number | null;

  @Column({ type: 'simple-json', nullable: true })
  rubric: Rubric | null;

  @Column({ type: 'text', nullable: true })
  feedback: string | null;

  @Column({ type: 'boolean', default: false })
  isHighlight: boolean;

  @Column({ type: 'boolean', default: false })
  timedOut: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
