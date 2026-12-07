import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

/** Llega como multipart/form-data junto con el audio, por eso los números se transforman. */
export class AnswerDto {
  @IsOptional()
  @IsString()
  @MaxLength(6000)
  transcript?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(600)
  durationSec?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  tabSwitches?: number;
}
