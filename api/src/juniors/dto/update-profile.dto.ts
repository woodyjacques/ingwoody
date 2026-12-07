import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, IsUrl, Length, MaxLength } from 'class-validator';
import { STACK_OPTIONS } from '../../common/constants/stack';

export class UpdateProfileDto {
  @IsOptional() @IsString() @Length(3, 80) fullName?: string;
  @IsOptional() @IsString() @Length(2, 60) country?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15, { message: 'Elige como máximo 15 tecnologías' })
  @IsIn(STACK_OPTIONS as unknown as string[], { each: true, message: 'Tecnología no válida' })
  stack?: string[];

  @IsOptional() @IsString() @MaxLength(255) stackOther?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl({ require_protocol: true, host_whitelist: ['github.com', 'www.github.com'] }, { message: 'Debe ser un enlace a github.com (con https://)' })
  githubUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl({ require_protocol: true }, { message: 'El enlace de LinkedIn no es válido' })
  linkedinUrl?: string;

  @IsOptional() @IsString() @MaxLength(600, { message: 'La bio puede tener hasta 600 caracteres' }) bio?: string;
  @IsOptional() @IsBoolean() speaksSpanish?: boolean;
}

export class VisibilityDto {
  @IsBoolean() isPublic: boolean;
}
