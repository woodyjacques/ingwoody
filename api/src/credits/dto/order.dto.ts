import { IsIn, IsInt, Min } from 'class-validator';

export class CreateOrderDto {
  @IsInt() @Min(1) packageId: number;
  @IsIn(['paypal', 'manual'], { message: 'Método de pago no válido' }) method: 'paypal' | 'manual';
}
