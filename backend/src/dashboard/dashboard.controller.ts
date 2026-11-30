import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

@ApiTags('dashboard')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @ApiOperation({ summary: 'Compteurs et agrégations globales (filtres projet, fournisseur, période)' })
  @ApiResponse({ status: 200, description: 'Compteurs, répartitions par statut, monitoring, derniers incidents.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get('summary')
  summary(@Query() query: DashboardQueryDto) {
    return this.service.summary(query);
  }

  @ApiOperation({ summary: 'Série temporelle moyenne CPU / RAM / disponibilité des serveurs filtrés' })
  @ApiResponse({ status: 200, description: 'Points { timestamp, cpu, ram, availability, samples }.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get('usage')
  usage(@Query() query: DashboardQueryDto) {
    return this.service.usage(query);
  }
}
