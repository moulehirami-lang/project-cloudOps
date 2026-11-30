import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AlertsService } from '../alerts/alerts.service';
import { bucketize, periodStart, round1 } from '../common/utils/period';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMetricDto } from './dto/create-metric.dto';
import { MetricsFilterDto, MetricsQueryDto } from './dto/metrics-query.dto';
import { UpdateMetricDto } from './dto/update-metric.dto';

export { CreateMetricDto, UpdateMetricDto };

@Injectable()
export class MetricsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly alerts: AlertsService,
  ) {}

  private where(filter: MetricsFilterDto): Prisma.MetricWhereInput {
    return {
      recordedAt: { gte: periodStart(filter.period) },
      ...(filter.serverId && { serverId: filter.serverId }),
    };
  }

  async findAll(query: MetricsQueryDto) {
    const { page, limit, serverId, period, from, to } = query;

    // from/to explicites prioritaires, sinon période glissante si fournie
    const recordedAt: Prisma.DateTimeFilter | undefined =
      from || to
        ? { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) }
        : period
          ? { gte: periodStart(period) }
          : undefined;

    const where: Prisma.MetricWhereInput = {
      ...(serverId && { serverId }),
      ...(recordedAt && { recordedAt }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.metric.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { recordedAt: 'desc' },
        include: { server: { select: { id: true, name: true } } },
      }),
      this.prisma.metric.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const metric = await this.prisma.metric.findUnique({
      where: { id },
      include: { server: { select: { id: true, name: true } } },
    });
    if (!metric) throw new NotFoundException(`Métrique #${id} introuvable`);
    return metric;
  }

  /** Enregistre une mesure puis vérifie les seuils d'alerte */
  async create(dto: CreateMetricDto) {
    const metric = await this.prisma.metric.create({ data: dto });
    const triggeredAlerts = await this.alerts.evaluateMetric(metric);
    return { ...metric, triggeredAlerts };
  }

  async update(id: number, dto: UpdateMetricDto) {
    await this.findOne(id);
    return this.prisma.metric.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.metric.delete({ where: { id } });
  }

  /** Historique agrégé (moyennes CPU / RAM / disponibilité par tranche de temps) */
  async history(filter: MetricsFilterDto) {
    const rows = await this.prisma.metric.findMany({
      where: this.where(filter),
      select: { cpuUsage: true, ramUsage: true, isUp: true, recordedAt: true },
      orderBy: { recordedAt: 'asc' },
    });
    return { period: filter.period, serverId: filter.serverId ?? null, points: bucketize(rows, filter.period) };
  }

  /**
   * Disponibilité calculée par serveur sur la période :
   * part des mesures où le serveur répondait (isUp), + moyennes et pics CPU / RAM.
   */
  async availability(filter: MetricsFilterDto) {
    const where = this.where(filter);
    const [stats, upCounts, servers] = await Promise.all([
      this.prisma.metric.groupBy({
        by: ['serverId'],
        where,
        _count: { _all: true },
        _avg: { cpuUsage: true, ramUsage: true },
        _max: { cpuUsage: true, ramUsage: true, recordedAt: true },
      }),
      this.prisma.metric.groupBy({ by: ['serverId'], where: { ...where, isUp: true }, _count: { _all: true } }),
      this.prisma.server.findMany({
        where: filter.serverId ? { id: filter.serverId } : {},
        select: { id: true, name: true, status: true },
        orderBy: { id: 'asc' },
      }),
    ]);

    return servers.map((s) => {
      const st = stats.find((x) => x.serverId === s.id);
      const samples = st?._count._all ?? 0;
      const up = upCounts.find((x) => x.serverId === s.id)?._count._all ?? 0;
      return {
        serverId: s.id,
        serverName: s.name,
        status: s.status,
        period: filter.period,
        samples,
        upSamples: up,
        availability: samples ? round1((up / samples) * 100) : null,
        avgCpu: st?._avg.cpuUsage != null ? round1(st._avg.cpuUsage) : null,
        avgRam: st?._avg.ramUsage != null ? round1(st._avg.ramUsage) : null,
        maxCpu: st?._max.cpuUsage ?? null,
        maxRam: st?._max.ramUsage ?? null,
        lastRecordedAt: st?._max.recordedAt ?? null,
      };
    });
  }
}
