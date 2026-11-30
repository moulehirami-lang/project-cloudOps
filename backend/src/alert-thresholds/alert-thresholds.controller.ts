import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AlertThresholdsService } from './alert-thresholds.service';
import { AlertThresholdsQueryDto } from './dto/alert-thresholds-query.dto';
import { CreateAlertThresholdDto } from './dto/create-alert-threshold.dto';
import { UpdateAlertThresholdDto } from './dto/update-alert-threshold.dto';

@ApiTags('alert-thresholds')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('alert-thresholds')
export class AlertThresholdsController {
  constructor(private readonly service: AlertThresholdsService) {}

  @ApiOperation({ summary: "Lister les seuils d'alerte (filtres : type, gravité, actif, serveur)" })
  @ApiResponse({ status: 200, description: 'Liste des seuils.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get()
  findAll(@Query() query: AlertThresholdsQueryDto) {
    return this.service.findAll(query);
  }

  @ApiOperation({ summary: 'Obtenir un seuil par ID' })
  @ApiResponse({ status: 200, description: 'Seuil trouvé.' })
  @ApiResponse({ status: 404, description: 'Seuil introuvable.' })
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @ApiOperation({ summary: 'Créer un seuil (ADMIN, DEVOPS). serverId null = seuil global' })
  @ApiResponse({ status: 201, description: 'Seuil créé.' })
  @ApiResponse({ status: 400, description: 'Données invalides.' })
  @ApiResponse({ status: 403, description: 'Droits insuffisants.' })
  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post()
  create(@Body() dto: CreateAlertThresholdDto) {
    return this.service.create(dto);
  }

  @ApiOperation({ summary: 'Modifier un seuil (ADMIN, DEVOPS)' })
  @ApiResponse({ status: 200, description: 'Seuil mis à jour.' })
  @ApiResponse({ status: 404, description: 'Seuil introuvable.' })
  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAlertThresholdDto) {
    return this.service.update(id, dto);
  }

  @ApiOperation({ summary: 'Supprimer un seuil (ADMIN uniquement), les alertes passées sont conservées' })
  @ApiResponse({ status: 200, description: 'Seuil supprimé.' })
  @ApiResponse({ status: 403, description: 'Droits insuffisants.' })
  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
