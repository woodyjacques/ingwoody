import { Body, Controller, Get, Headers, Param, ParseIntPipe, Post, Query, RawBodyRequest, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { CreditsService } from './credits.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { CreateOrderDto } from './dto/order.dto';

@ApiTags('credits')
@Controller()
export class CreditsController {
  constructor(private readonly credits: CreditsService) {}

  /** Paquetes públicos: `?audience=junior` para los de juniors (por defecto, empresas). */
  @Get('credits/packages')
  packages(@Query('audience') audience?: string) {
    return this.credits.listPackages(audience === 'junior' ? 'junior' : 'company');
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.JUNIOR)
  @Throttle({ default: { ttl: 3_600_000, limit: 20 } })
  @Post('credits/orders')
  create(@GetUser() user: User, @Body() dto: CreateOrderDto) {
    return this.credits.createOrder(user, dto.packageId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.JUNIOR)
  @Post('credits/orders/:id/capture')
  capture(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.credits.capture(user, id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.JUNIOR)
  @Post('credits/orders/:id/cancel')
  cancel(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.credits.cancelOwn(user, id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.JUNIOR)
  @Get('credits/orders')
  orders(@GetUser() user: User) {
    return this.credits.myOrders(user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.JUNIOR)
  @Get('credits/transactions')
  transactions(@GetUser() user: User) {
    return this.credits.myTransactions(user);
  }

  /** PayPal llama aquí. Se verifica la firma con la API de PayPal antes de hacer nada. */
  @Post('webhooks/paypal')
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  webhook(@Req() req: RawBodyRequest<Request>, @Headers() headers: Record<string, string>) {
    const raw = req.rawBody?.toString('utf8') || JSON.stringify(req.body || {});
    return this.credits.handleWebhook(headers, raw);
  }
}
