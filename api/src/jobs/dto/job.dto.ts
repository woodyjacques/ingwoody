import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min, ValidateIf } from 'class-validator';

const emptyToNull = () => Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value));

export class JobDto {
  @IsString() @Length(5, 120) title: string;
  @IsString() @Length(50, 3000, { message: 'La descripción debe tener entre 50 y 3000 caracteres' }) description: string;
  @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) @MaxLength(30, { each: true }) stack: string[];
  @IsIn(['remote', 'hybrid', 'onsite']) modality: 'remote' | 'hybrid' | 'onsite';
  @IsIn(['full_time', 'part_time', 'internship', 'freelance']) type: 'full_time' | 'part_time' | 'internship' | 'freelance';
  @IsOptional() @emptyToNull() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(60) country?: string | null;
  @IsOptional() @emptyToNull() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(80) city?: string | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) @Max(1_000_000) salaryMin?: number | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) @Max(1_000_000) salaryMax?: number | null;
  @IsOptional() @IsIn(['USD', 'EUR', 'MXN', 'COP', 'ARS', 'CLP', 'PEN', 'DOP', 'BRL']) salaryCurrency?: string;
}

export class JobStatusDto {
  @IsIn(['open', 'closed']) status: 'open' | 'closed';
}

export class ApplyDto {
  @IsString() @Length(20, 1500, { message: 'Cuéntale a la empresa por qué te interesa (entre 20 y 1500 caracteres)' }) message: string;
}

export class JobsQueryDto {
  @IsOptional() @IsString() @MaxLength(400) stack?: string; // "react,nestjs"
  @IsOptional() @IsIn(['remote', 'hybrid', 'onsite']) modality?: string;
  @IsOptional() @IsIn(['full_time', 'part_time', 'internship', 'freelance']) type?: string;
  @IsOptional() @IsString() @MaxLength(60) country?: string;
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() page?: string;
}
