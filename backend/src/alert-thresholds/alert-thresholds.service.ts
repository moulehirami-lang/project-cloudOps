import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AlertThresholdsQueryDto } from './dto/alert-thresholds-query.dto';
import { CreateAlertThresholdDto } from './dto/create-alert-threshold.dto';
import { UpdateAlertThresholdDto } from './dto/update-alert-threshold.dto';

@Injectable()
export class AlertThresholdsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: AlertThresholdsQueryDto) {
    const where: Prisma.AlertThresholdWhereInput = {
      ...(query.metricType && { metricType: query.metricType }),
      ...(query.severity && { severity: query.severity }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
      ...(query.serverId && { OR: [{ serverId: query.serverId }, { serverId: null }] }),
    };
    return this.prisma.alertThreshold.findMany({
      where,
      include: { server: { select: { id: true, name: true } }, _count: { select: { alerts: true } } },
      orderBy: [{ metricType: 'asc' }, { value: 'asc' }],
    });
  }

  async findOne(id: number) {
    const threshold = await this.prisma.alertThreshold.findUnique({
      where: { id },
      include: { server: { select: { id: true, name: true } } },
    });
    if (!threshold) throw new NotFoundException(`Seuil #${id} introuvable`);
    return threshold;
  }

  create(dto: CreateAlertThresholdDto) {
    return this.prisma.alertThreshold.create({ data: dto });
  }

  async update(id: number, dto: UpdateAlertThresholdDto) {
    await this.findOne(id);
    return this.prisma.alertThreshold.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    // Les alertes déjà déclenchées sont conservées (thresholdId passe à NULL)
    return this.prisma.alertThreshold.delete({ where: { id } });
  }
}
