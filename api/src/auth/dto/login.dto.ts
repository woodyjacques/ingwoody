import { IsEmail, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail({}, { message: 'Correo no válido' })
  email: string;

  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}

export class EmailDto {
  @Transform(({ value }) => String(value).toLowerCase().trim())
  @IsEmail({}, { message: 'Correo no válido' })
  email: string;
}

export class TokenDto {
  @IsString()
  @MinLength(32)
  @MaxLength(64)
  token: string;
}

export class ResetPasswordDto extends TokenDto {
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  newPassword: string;
}

/** Cambios de la propia cuenta en un solo formulario; la contraseña actual solo se exige para cambiar la contraseña. */
export class UpdateAccountDto {
  @IsOptional()
  @IsString()
  @MaxLength(72)
  currentPassword?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.toLowerCase().trim() : value))
  @ValidateIf((_, v) => v !== '' && v !== null && v !== undefined)
  @IsEmail({}, { message: 'Correo no válido' })
  email?: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== '' && v !== null && v !== undefined)
  @IsString()
  @MinLength(8, { message: 'La contraseña nueva debe tener al menos 8 caracteres' })
  @MaxLength(72)
  newPassword?: string;
}
