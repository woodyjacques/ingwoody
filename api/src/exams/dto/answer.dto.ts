import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class AnswerDto {
  /** Índice de la opción elegida. Se omite cuando se acabó el tiempo sin elegir. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9)
  choice?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(600)
  durationSec?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  tabSwitches?: number;
}
