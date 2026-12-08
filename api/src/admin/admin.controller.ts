import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { CreditsService } from '../credits/credits.service';
import { ContactsService } from '../contacts/contacts.service';
import { SettingsService } from '../settings/settings.service';
import { AiService } from '../ai/ai.service';
import { AdjustCreditsDto, ExamPolicyDto, ListQueryDto, NoteDto, PackagesDto, ReviewDecisionDto, SettingDto, SuspendDto } from './dto/admin.dto';
import { ProfileReviewService } from '../reviews/profile-review.service';
import { JobsService } from '../jobs/jobs.service';
import { ReviewStatus } from '../reviews/review.types';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly credits: CreditsService,
    private readonly contacts: ContactsService,
    private readonly settings: SettingsService,
    private readonly ai: AiService,
    private readonly reviews: ProfileReviewService,
    private readonly jobs: JobsService,
  ) {}

  @Get('metrics') metrics() { return this.admin.metrics(); }
  @Get('ai') aiStats() { return this.ai.stats(); }

  @Get('juniors') juniors(@Query() q: ListQueryDto) { return this.admin.listJuniors(q.q, Math.max(1, Number(q.page) || 1), q.status); }
  @Get('juniors/:id') junior(@Param('id', ParseIntPipe) id: number) { return this.admin.juniorDetail(id); }
  @Post('juniors/:id/allow-retake') allowRetake(@Param('id', ParseIntPipe) id: number) { return this.admin.allowRetake(id); }
  @Patch('juniors/:id/exam-policy') examPolicy(@Param('id', ParseIntPipe) id: number, @Body() dto: ExamPolicyDto) { return this.admin.setExamPolicy(id, dto); }
  @Patch('juniors/:id/review') reviewJunior(@Param('id', ParseIntPipe) id: number, @Body() dto: ReviewDecisionDto) { return this.reviews.setJunior(id, dto.status as ReviewStatus.APPROVED | ReviewStatus.REJECTED, dto.note); }
  @Post('juniors/:id/review/run') rerunJunior(@Param('id', ParseIntPipe) id: number) { return this.reviews.reviewJuniorById(id, true); }

  @Get('companies') companies(@Query() q: ListQueryDto) { return this.admin.listCompanies(q.q, Math.max(1, Number(q.page) || 1), q.status); }
  @Patch('companies/:id/review') reviewCompany(@Param('id', ParseIntPipe) id: number, @Body() dto: ReviewDecisionDto) { return this.reviews.setCompany(id, dto.status as ReviewStatus.APPROVED | ReviewStatus.REJECTED, dto.note); }
  @Post('companies/:id/review/run') rerunCompany(@Param('id', ParseIntPipe) id: number) { return this.reviews.reviewCompanyById(id, true); }
  @Post('companies/:id/credits') adjust(@GetUser() admin: User, @Param('id', ParseIntPipe) id: number, @Body() dto: AdjustCreditsDto) { return this.credits.adminAdjust({ companyId: id }, dto.delta, dto.note, admin.id); }
  @Post('juniors/:id/credits') adjustJunior(@GetUser() admin: User, @Param('id', ParseIntPipe) id: number, @Body() dto: AdjustCreditsDto) { return this.credits.adminAdjust({ juniorId: id }, dto.delta, dto.note, admin.id); }

  /** Cuentas repetidas: volver a comprobar, o descartar la alerta (regala la bienvenida y manda el perfil a revisión). */
  @Post('users/:id/duplicates/check') checkDuplicates(@Param('id', ParseIntPipe) id: number) { return this.admin.checkDuplicates(id); }
  @Post('users/:id/duplicates/clear') clearDuplicates(@Param('id', ParseIntPipe) id: number) { return this.admin.clearDuplicates(id); }

  @Get('jobs') jobsList(@Query() q: ListQueryDto) { return this.jobs.adminList(q.status, Math.max(1, Number(q.page) || 1)); }
  @Patch('jobs/:id/review') reviewJob(@Param('id', ParseIntPipe) id: number, @Body() dto: ReviewDecisionDto) { return this.reviews.setJob(id, dto.status as ReviewStatus.APPROVED | ReviewStatus.REJECTED, dto.note); }
  @Post('jobs/:id/review/run') rerunJob(@Param('id', ParseIntPipe) id: number) { return this.reviews.reviewJobById(id, true); }
  @Delete('jobs/:id') removeJob(@Param('id', ParseIntPipe) id: number) { return this.jobs.adminRemove(id); }

  @Get('exams') exams(@Query() q: ListQueryDto) { return this.admin.listExams(q.status, Math.max(1, Number(q.page) || 1)); }
  @Get('exams/:id') exam(@Param('id', ParseIntPipe) id: number) { return this.admin.examDetail(id); }

  @Get('contacts') allContacts(@Query() q: ListQueryDto) { return this.contacts.all(q.status); }

  @Get('orders') orders(@Query() q: ListQueryDto) { return this.credits.allOrders(q.status); }
  @Get('exam-retakes') examRetakes(@Query() q: ListQueryDto) { return this.admin.examRetakes(q.status); }
  @Post('orders/:id/cancel') cancel(@Param('id', ParseIntPipe) id: number, @Body() dto: NoteDto) { return this.credits.cancel(id, dto.note || null); }

  @Get('packages') packages() { return this.credits.allPackages(); }
  @Put('packages') savePackages(@Body() dto: PackagesDto) { return this.credits.savePackages(dto.packages); }

  @Get('settings') allSettings() { return this.settings.all(); }
  @Put('settings') saveSetting(@Body() dto: SettingDto) { return this.settings.set(dto.key, dto.value).then(() => ({ ok: true })); }

  @Patch('users/:id/suspend') suspend(@Param('id', ParseIntPipe) id: number, @Body() dto: SuspendDto) { return this.admin.setSuspended(id, dto.suspended, dto.reason); }
  @Post('users/:id/verify') verify(@Param('id', ParseIntPipe) id: number) { return this.admin.verifyUser(id); }
  @Delete('users/:id') remove(@GetUser() admin: User, @Param('id', ParseIntPipe) id: number) { return this.admin.deleteUser(id, admin.id); }
}
