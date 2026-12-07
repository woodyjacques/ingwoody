import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CompaniesService } from './companies.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { SearchQueryDto, UpdateCompanyDto } from './dto/company.dto';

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

  @Get('search')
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
