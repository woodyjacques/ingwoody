import { Body, Controller, Get, Param, ParseIntPipe, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ExamsService } from './exams.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { AnswerDto } from './dto/answer.dto';

@ApiTags('exams')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.JUNIOR)
@Controller('exams')
export class ExamsController {
  constructor(private readonly exams: ExamsService) {}

  @Get('status')
  status(@GetUser() user: User) {
    return this.exams.status(user.id);
  }

  @Get('me')
  mine(@GetUser() user: User) {
    return this.exams.mine(user.id);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 5 } })
  @Post('start')
  start(@GetUser() user: User) {
    return this.exams.start(user.id);
  }

  @Get(':id')
  result(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.exams.result(user.id, id);
  }

  @Get(':id/questions/:idx')
  question(@GetUser() user: User, @Param('id', ParseIntPipe) id: number, @Param('idx', ParseIntPipe) idx: number) {
    return this.exams.question(user.id, id, idx);
  }

  @Post(':id/answers/:idx')
  @UseInterceptors(FileInterceptor('audio', { limits: { fileSize: 3 * 1024 * 1024 + 1024 } }))
  answer(
    @GetUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Param('idx', ParseIntPipe) idx: number,
    @Body() dto: AnswerDto,
    @UploadedFile() audio?: Express.Multer.File,
  ) {
    return this.exams.answer(user.id, id, idx, dto, audio);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 10 } })
  @Post(':id/submit')
  submit(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.exams.submit(user.id, id);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 5 } })
  @Post(':id/regrade')
  regrade(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.exams.regrade(user.id, id);
  }

  @Throttle({ default: { ttl: 3_600_000, limit: 40 } })
  @Post('transcribe')
  @UseInterceptors(FileInterceptor('audio', { limits: { fileSize: 3 * 1024 * 1024 + 1024 } }))
  transcribe(@UploadedFile() audio?: Express.Multer.File) {
    return this.exams.transcribe(audio);
  }
}
