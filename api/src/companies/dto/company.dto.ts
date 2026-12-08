import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUrl, Length, MaxLength, ValidateIf } from 'class-validator';

export class UpdateCompanyDto {
  @IsOptional() @IsString() @Length(2, 120) name?: string;
  @IsOptional() @IsString() @Length(2, 60) country?: string;
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value))
  @ValidateIf((_, v) => v !== null)
  @IsString() @MaxLength(255) @IsUrl({ require_protocol: true }, { message: 'El sitio web no es válido (incluye https://)' })
  website?: string | null;
  @IsOptional() @IsIn(['1-10', '11-50', '51-200', '201-500', '500+']) size?: string;
  @IsOptional() @IsString() @Length(3, 80) contactName?: string;
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value))
  @ValidateIf((_, v) => v !== null)
  @IsString() @MaxLength(600, { message: 'La descripción no puede pasar de 600 caracteres' })
  about?: string | null;
}

export class SearchQueryDto {
  @IsOptional() @IsString() @MaxLength(400) stack?: string; // "react,nestjs"
  @IsOptional() @IsIn(['inicial', 'en_desarrollo', 'solido', 'destacado']) level?: string;
  @IsOptional() @IsString() @MaxLength(60) country?: string;
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() page?: string;
}
