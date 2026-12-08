import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CompaniesService } from './companies.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { SearchQueryDto, UpdateCompanyDto } from './dto/company.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';

@ApiTags('companies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.COMPANY)
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get('me')
  me(@GetUser() user: User) {
    return this.companies.me(user.id);
  }

  @Put('me')
  update(@GetUser() user: User, @Body() dto: UpdateCompanyDto) {
    return this.companies.update(user.id, dto);
  }

  @Post('me/logo')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 + 1024 } }))
  logo(@GetUser() user: User, @UploadedFile() file?: Express.Multer.File) {
    return this.companies.uploadLogo(user.id, file);
  }

  @Delete('me/logo')
  removeLogo(@GetUser() user: User) {
    return this.companies.removeLogo(user.id);
  }

  @Get('search')
  @Throttle({ default: { ttl: 60_000, limit: 40 } })
  search(@GetUser() user: User, @Query() q: SearchQueryDto) {
    return this.companies.searchFor(user.id, q);
  }

  @Get('countries')
  countries() {
    return this.companies.countries();
  }

  @Get('me/saved')
  saved(@GetUser() user: User) {
    return this.companies.listSaved(user.id);
  }

  @Post('me/saved/:juniorId')
  save(@GetUser() user: User, @Param('juniorId', ParseIntPipe) juniorId: number) {
    return this.companies.save(user.id, juniorId);
  }

  @Delete('me/saved/:juniorId')
  unsave(@GetUser() user: User, @Param('juniorId', ParseIntPipe) juniorId: number) {
    return this.companies.unsave(user.id, juniorId);
  }
}
