import { IsArray, IsBoolean, IsIn, IsInt, IsISO8601, IsNumber, IsOptional, IsString, Length, Max, MaxLength, Min, ValidateIf, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class SuspendDto {
  @IsBoolean() suspended: boolean;
  @IsOptional() @IsString() @MaxLength(255) reason?: string;
}

/** Política individual del examen. `null` quita la excepción; omitir deja el valor como está. */
export class ExamPolicyDto {
  @IsOptional() @ValidateIf((o) => o.cooldownDays !== null) @IsInt() @Min(0) @Max(365) cooldownDays?: number | null;
  @IsOptional() @ValidateIf((o) => o.retakeAt !== null) @IsISO8601() retakeAt?: string | null;
}

/** Decisión manual sobre la revisión de un perfil. */
export class ReviewDecisionDto {
  @IsIn(['approved', 'rejected']) status: 'approved' | 'rejected';
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class NoteDto {
  @IsOptional() @IsString() @MaxLength(255) note?: string;
}

export class SettingDto {
  @IsString() @Length(1, 100) key: string;
  @IsString() @MaxLength(5000) value: string;
}

export class PackageDto {
  @IsOptional() @IsInt() id?: number;
  @IsString() @Length(1, 60) name: string;
  @IsInt() @Min(1) @Max(1000) credits: number;
  @IsNumber() @Min(0) @Max(100000) priceUsd: number;
  @IsBoolean() isActive: boolean;
  @IsInt() @Min(0) sortOrder: number;
  @IsOptional() @IsIn(['company', 'junior']) audience?: 'company' | 'junior';
}

export class PackagesDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => PackageDto) packages: PackageDto[];
}

export class AdjustCreditsDto {
  @IsInt() @Min(-1000) @Max(1000) delta: number;
  @IsString() @Length(3, 255) note: string;
}

export class ListQueryDto {
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() page?: string;
}
