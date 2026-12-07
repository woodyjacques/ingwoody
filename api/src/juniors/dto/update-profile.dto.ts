import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, IsUrl, Length, MaxLength, ValidateIf } from 'class-validator';
import { STACK_OPTIONS } from '../../common/constants/stack';

/** Campo opcional que el formulario manda como "" cuando se deja vacío: lo guardamos como null. */
const EmptyToNull = () => Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : typeof value === 'string' ? value.trim() : value));

export class UpdateProfileDto {
  @IsOptional() @IsString() @Length(3, 80) fullName?: string;
  @IsOptional() @IsString() @Length(2, 60) country?: string;
  @IsOptional() @EmptyToNull() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(80) city?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15, { message: 'Elige como máximo 15 tecnologías' })
  @IsIn(STACK_OPTIONS as unknown as string[], { each: true, message: 'Tecnología no válida' })
  stack?: string[];

  @IsOptional() @EmptyToNull() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(255) stackOther?: string | null;

  @IsOptional()
  @EmptyToNull()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(255)
  @IsUrl({ require_protocol: true, host_whitelist: ['github.com', 'www.github.com'] }, { message: 'Debe ser un enlace a github.com (con https://)' })
  githubUrl?: string | null;

  @IsOptional()
  @EmptyToNull()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(255)
  @IsUrl({ require_protocol: true }, { message: 'El enlace de LinkedIn no es válido' })
  linkedinUrl?: string | null;

  @IsOptional() @EmptyToNull() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(600, { message: 'La bio puede tener hasta 600 caracteres' }) bio?: string | null;
  @IsOptional() @IsBoolean() speaksSpanish?: boolean;
}

export class VisibilityDto {
  @IsBoolean() isPublic: boolean;
}
