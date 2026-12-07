import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, Length, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class SuspendDto {
  @IsBoolean() suspended: boolean;
  @IsOptional() @IsString() @MaxLength(255) reason?: string;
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
