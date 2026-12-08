import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { JuniorProfile, JuniorLevel } from '../../juniors/entities/junior-profile.entity';
import { ExamAnswer } from './exam-answer.entity';

export enum ExamStatus {
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  GRADED = 'graded',
  EXPIRED = 'expired',
  FAILED = 'failed',
}

/** Pregunta de selección múltiple. `correct` y `explanation` nunca se envían al junior hasta que el examen está calificado. */
export interface ExamQuestion {
  idx: number;
  topic: string;
  text: string;
  options: string[];
  correct: number;
  explanation: string;
}

@Entity('exams')
export class Exam {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  juniorId: number;

  @ManyToOne(() => JuniorProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'juniorId' })
  junior: JuniorProfile;

  @Column({ type: 'enum', enum: ExamStatus, default: ExamStatus.IN_PROGRESS })
  status: ExamStatus;

  @Column({ type: 'simple-json' })
  questions: ExamQuestion[];

  /** true mientras la IA sigue agregando preguntas (se generan en streaming al empezar). */
  @Column({ type: 'boolean', default: false })
  generating: boolean;

  @Column({ type: 'int', default: 90 })
  secondsPerQuestion: number;

  @Column({ type: 'datetime' })
  startedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  submittedAt: Date | null;

  @Column({ type: 'int', nullable: true })
  score: number | null;

  @Column({ type: 'enum', enum: JuniorLevel, nullable: true })
  level: JuniorLevel | null;

  /** Comentario general en español para el junior. */
  @Column({ type: 'text', nullable: true })
  feedback: string | null;

  /** Señales anti-trampa (no bloquean, se guardan para el admin). */
  @Column({ type: 'int', default: 0 })
  tabSwitches: number;

  @Column({ type: 'simple-json', nullable: true })
  flags: string[] | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  error: string | null;

  @OneToMany(() => ExamAnswer, (a) => a.exam, { cascade: true })
  answers: ExamAnswer[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
