import { IsEmail, IsIn, IsISO8601, IsOptional, IsString, IsUrl, Length, Matches, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { GITHUB_PROFILE_RE, normalizeGithubUrl } from '../../common/utils/github';

export class RegisterJuniorDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail({}, { message: 'Correo no válido' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password: string;

  @IsString()
  @Length(3, 80, { message: 'Escribe tu nombre completo' })
  fullName: string;

  @IsString()
  @Length(2, 60)
  country: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  /** Solo para comprobar mayoría de edad. Nunca se muestra. */
  @IsISO8601({ strict: true }, { message: 'Fecha de nacimiento no válida' })
  birthDate: string;

  @IsOptional()
  @Transform(({ value }) => normalizeGithubUrl(value))
  @IsString()
  @MaxLength(255)
  @Matches(GITHUB_PROFILE_RE, { message: 'El enlace de GitHub debe ser un perfil: https://github.com/usuario' })
  githubUrl?: string;
}

export class RegisterCompanyDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail({}, { message: 'Correo no válido' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password: string;

  @IsString()
  @Length(2, 120, { message: 'Escribe el nombre de la empresa' })
  companyName: string;

  @IsString()
  @Length(2, 60)
  country: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl({ require_protocol: true }, { message: 'El sitio web no es válido (incluye https://)' })
  website?: string;

  @IsIn(['1-10', '11-50', '51-200', '201-500', '500+'], { message: 'Tamaño de empresa no válido' })
  size: string;

  @IsString()
  @Length(3, 80, { message: 'Escribe el nombre de la persona de contacto' })
  contactName: string;
}
