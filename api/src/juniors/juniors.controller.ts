import { Body, Controller, Delete, Get, Patch, Post, Put, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JuniorsService } from './juniors.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { UpdateProfileDto, VisibilityDto } from './dto/update-profile.dto';
import { STACK_OPTIONS, STACK_LABEL } from '../common/constants/stack';

@ApiTags('juniors')
@Controller('juniors')
export class JuniorsController {
  constructor(private readonly juniors: JuniorsService) {}

  @Get('stack-options')
  stackOptions() {
    return STACK_OPTIONS.map((k) => ({ key: k, label: STACK_LABEL[k] || k }));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Get('me')
  me(@GetUser() user: User) {
    return this.juniors.me(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Get('me/stats')
  stats(@GetUser() user: User) {
    return this.juniors.myStats(user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Put('me')
  update(@GetUser() user: User, @Body() dto: UpdateProfileDto) {
    return this.juniors.update(user.id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Patch('me/visibility')
  visibility(@GetUser() user: User, @Body() dto: VisibilityDto) {
    return this.juniors.setVisibility(user.id, dto.isPublic);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Throttle({ default: { ttl: 3_600_000, limit: 20 } })
  @Post('me/photo')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 + 1024 } }))
  photo(@GetUser() user: User, @UploadedFile() file?: Express.Multer.File) {
    return this.juniors.uploadPhoto(user.id, file);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Throttle({ default: { ttl: 3_600_000, limit: 6 } })
  @Post('me/cv')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 + 1024 } }))
  cv(@GetUser() user: User, @UploadedFile() file?: Express.Multer.File) {
    return this.juniors.uploadCv(user.id, file);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.JUNIOR)
  @Delete('me')
  remove(@GetUser() user: User) {
    return this.juniors.deleteAccount(user.id);
  }
}
