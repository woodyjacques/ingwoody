import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Exam } from './exam.entity';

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

  /** Índice de la opción elegida (null = no respondió a tiempo). */
  @Column({ type: 'int', nullable: true })
  choice: number | null;

  /** Se fija al calificar. */
  @Column({ type: 'boolean', nullable: true })
  isCorrect: boolean | null;

  @Column({ type: 'int', nullable: true })
  durationSec: number | null;

  @Column({ type: 'int', nullable: true })
  score: number | null;

  /** Explicación de la respuesta correcta (se copia de la pregunta al calificar). */
  @Column({ type: 'text', nullable: true })
  feedback: string | null;

  @Column({ type: 'boolean', default: false })
  timedOut: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
