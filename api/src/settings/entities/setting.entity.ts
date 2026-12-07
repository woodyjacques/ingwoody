import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Configuración editable desde el panel admin (textos de correos, avisos, etc.). */
@Entity('settings')
export class Setting {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  key: string;

  @Column({ type: 'text' })
  value: string;

  @UpdateDateColumn()
  updatedAt: Date;
}
