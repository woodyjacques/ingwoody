import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ContactsService } from './contacts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { CreateContactDto, RespondDto } from './dto/contact.dto';

@ApiTags('contacts')
@Controller('contacts')
export class ContactsController {
  constructor(private readonly contacts: ContactsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY)
  @Throttle({ default: { ttl: 3_600_000, limit: 30 } })
  @Post()
  create(@GetUser() user: User, @Body() dto: CreateContactDto) {
    return this.contacts.create(user.id, dto.juniorId, dto.message);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY)
  @Get('company')
  forCompany(@GetUser() user: User) {
    return this.contacts.listForCompany(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Get('junior')
  forJunior(@GetUser() user: User) {
    return this.contacts.listForJunior(user.id);
  }

  /** Página pública que abren los botones del correo. */
  @Get('t/:token')
  byToken(@Param('token') token: string) {
    return this.contacts.byToken(token);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 20 } })
  @Post('t/:token/respond')
  respond(@Param('token') token: string, @Body() dto: RespondDto) {
    return this.contacts.respond(token, dto.action);
  }
}
