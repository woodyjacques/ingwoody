import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JobsService } from './jobs.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { ApplyDto, JobDto, JobStatusDto, JobsQueryDto } from './dto/job.dto';
import { MODALITY_LABEL, JOB_TYPE_LABEL } from './entities/job.entity';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  // ───────────── Público ─────────────

  @Get()
  list(@Query() q: JobsQueryDto) {
    return this.jobs.list(q);
  }

  @Get('options')
  options() {
    return {
      modalities: Object.entries(MODALITY_LABEL).map(([key, label]) => ({ key, label })),
      types: Object.entries(JOB_TYPE_LABEL).map(([key, label]) => ({ key, label })),
    };
  }

  // ───────────── Empresa ─────────────

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Get('mine')
  mine(@GetUser() user: User) {
    return this.jobs.mine(user.id);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Throttle({ default: { ttl: 3_600_000, limit: 10 } })
  @Post()
  create(@GetUser() user: User, @Body() dto: JobDto) {
    return this.jobs.create(user.id, dto);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Put(':id')
  update(@GetUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: JobDto) {
    return this.jobs.update(user.id, id, dto);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Patch(':id/status')
  status(@GetUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: JobStatusDto) {
    return this.jobs.setStatus(user.id, id, dto.status);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Delete(':id')
  remove(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.jobs.remove(user.id, id);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Get(':id/applications')
  applications(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.jobs.applicationsFor(user.id, id);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Post(':id/applications/:appId/accept')
  accept(@GetUser() user: User, @Param('id', ParseIntPipe) id: number, @Param('appId', ParseIntPipe) appId: number) {
    return this.jobs.respond(user.id, id, appId, 'accept');
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.COMPANY)
  @Post(':id/applications/:appId/reject')
  reject(@GetUser() user: User, @Param('id', ParseIntPipe) id: number, @Param('appId', ParseIntPipe) appId: number) {
    return this.jobs.respond(user.id, id, appId, 'reject');
  }

  // ───────────── Junior ─────────────

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.JUNIOR)
  @Get('applications/mine')
  myApplications(@GetUser() user: User) {
    return this.jobs.myApplications(user.id);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.JUNIOR)
  @Throttle({ default: { ttl: 3_600_000, limit: 20 } })
  @Post(':id/apply')
  apply(@GetUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: ApplyDto) {
    return this.jobs.apply(user.id, id, dto.message);
  }

  // ───────────── Detalle (al final para que no capture las rutas fijas) ─────────────

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':slug')
  detail(@Param('slug') slug: string, @GetUser() viewer: User | null) {
    return this.jobs.detail(slug, viewer);
  }
}
