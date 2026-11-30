import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateMetricDto } from './dto/create-metric.dto';
import { MetricsFilterDto, MetricsQueryDto, SimulateQueryDto } from './dto/metrics-query.dto';
import { UpdateMetricDto } from './dto/update-metric.dto';
import { MetricsService } from './metrics.service';
import { MetricsSimulatorService } from './simulation/metrics-simulator.service';

@ApiTags('metrics')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('metrics')
export class MetricsController {
  constructor(
    private readonly service: MetricsService,
    private readonly simulator: MetricsSimulatorService,
  ) {}

  @ApiOperation({ summary: 'Lister les mesures (pagination, filtres serveur et période, les plus récentes en premier)' })
  @ApiResponse({ status: 200, description: 'Liste paginée des mesures : { data, meta }.' })
  @ApiResponse({ status: 400, description: 'Paramètres invalides.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get()
  findAll(@Query() query: MetricsQueryDto) { return this.service.findAll(query); }

  @ApiOperation({ summary: 'Historique agrégé CPU / RAM / disponibilité par tranche de temps' })
  @ApiResponse({ status: 200, description: 'Points { timestamp, cpu, ram, availability, samples }.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get('history')
  history(@Query() query: MetricsFilterDto) { return this.service.history(query); }

  @ApiOperation({ summary: 'Disponibilité calculée par serveur (part des mesures « en ligne ») + moyennes et pics' })
  @ApiResponse({ status: 200, description: 'Statistiques par serveur sur la période.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get('availability')
  availability(@Query() query: MetricsFilterDto) { return this.service.availability(query); }

  @ApiOperation({ summary: 'Déclencher immédiatement une collecte simulée (ADMIN, DEVOPS)' })
  @ApiResponse({ status: 201, description: 'Mesures créées et alertes éventuellement déclenchées.' })
  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post('simulate')
  simulate(@Query() query: SimulateQueryDto) { return this.simulator.tick(query.serverId); }

  @ApiOperation({ summary: 'Obtenir une métrique par ID' })
  @ApiResponse({ status: 200, description: 'Métrique trouvée.' })
  @ApiResponse({ status: 404, description: 'Métrique introuvable.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }

  @ApiOperation({ summary: "Enregistrer une métrique (ADMIN, DEVOPS), les seuils d'alerte sont vérifiés" })
  @ApiResponse({ status: 201, description: 'Métrique enregistrée (+ alertes déclenchées).' })
  @ApiResponse({ status: 400, description: 'Données invalides.' })
  @ApiResponse({ status: 403, description: 'Droits insuffisants.' })
  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post()
  create(@Body() dto: CreateMetricDto) { return this.service.create(dto); }

  @ApiOperation({ summary: 'Modifier une métrique (ADMIN, DEVOPS)' })
  @ApiResponse({ status: 200, description: 'Métrique mise à jour.' })
  @ApiResponse({ status: 403, description: 'Droits insuffisants.' })
  @ApiResponse({ status: 404, description: 'Métrique introuvable.' })
  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMetricDto) { return this.service.update(id, dto); }

  @ApiOperation({ summary: 'Supprimer une métrique (ADMIN uniquement)' })
  @ApiResponse({ status: 200, description: 'Métrique supprimée.' })
  @ApiResponse({ status: 403, description: 'Droits insuffisants.' })
  @ApiResponse({ status: 404, description: 'Métrique introuvable.' })
  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
