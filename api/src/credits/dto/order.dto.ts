import { IsInt, Min } from 'class-validator';

/** Todos los pagos van por PayPal. */
export class CreateOrderDto {
  @IsInt() @Min(1) packageId: number;
}
