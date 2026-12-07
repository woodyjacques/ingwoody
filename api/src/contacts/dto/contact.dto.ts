import { IsIn, IsInt, IsString, Length, Min } from 'class-validator';

export class CreateContactDto {
  @IsInt() @Min(1) juniorId: number;

  @IsString()
  @Length(30, 2000, { message: 'El mensaje debe tener entre 30 y 2000 caracteres' })
  message: string;
}

export class RespondDto {
  @IsIn(['aceptar', 'rechazar'], { message: 'Respuesta no válida' })
  action: 'aceptar' | 'rechazar';
}
