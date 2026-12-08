import { Body, Controller, Get, Ip, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterCompanyDto, RegisterJuniorDto } from './dto/register.dto';
import { ChangePasswordDto, EmailDto, LoginDto, ResetPasswordDto, TokenDto, UpdateAccountDto } from './dto/login.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Throttle({ default: { ttl: 3_600_000, limit: 10 } })
  @Post('register/junior')
  registerJunior(@Body() dto: RegisterJuniorDto, @Ip() ip: string) {
    return this.auth.registerJunior(dto, ip);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 10 } })
  @Post('register/company')
  registerCompany(@Body() dto: RegisterCompanyDto, @Ip() ip: string) {
    return this.auth.registerCompany(dto, ip);
  }

  @Throttle({ default: { ttl: 900_000, limit: 15 } })
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('verify-email')
  verifyEmail(@Body() dto: TokenDto) {
    return this.auth.verifyEmail(dto.token);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 5 } })
  @Post('resend-verification')
  resend(@Body() dto: EmailDto) {
    return this.auth.resendVerification(dto.email);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 5 } })
  @Post('forgot-password')
  forgot(@Body() dto: EmailDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Post('reset-password')
  reset(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.password);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@GetUser() user: User) {
    return this.auth.me(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  changePassword(@GetUser() user: User, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(user.id, dto.currentPassword, dto.newPassword);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('account')
  updateAccount(@GetUser() user: User, @Body() dto: UpdateAccountDto) {
    return this.auth.updateAccount(user.id, dto);
  }
}
