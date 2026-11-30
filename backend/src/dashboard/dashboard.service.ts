import { Injectable } from '@nestjs/common';
import { AlertStatus, AppStatus, Prisma, ServerStatus, Severity } from '@prisma/client';
import { bucketize, periodStart, round1 } from '../common/utils/period';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

/** Transforme un groupBy en objet { valeur: nombre } avec toutes les clés de l'énumération */
function toCounts<K extends string>(keys: K[], rows: { key: K; count: number }[]) {
  return Object.fromEntries(keys.map((k) => [k, rows.find((r) => r.key === k)?.count ?? 0])) as Record<K, number>;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /** Filtre serveurs commun : projet (via l'environnement) et fournisseur */
  private serverWhere(q: DashboardQueryDto): Prisma.ServerWhereInput {
    return {
      ...(q.projectId && { environment: { projectId: q.projectId } }),
      ...(q.provider && { provider: q.provider }),
    };
  }

  async summary(q: DashboardQueryDto) {
    const serverWhere = this.serverWhere(q);
    const appWhere: Prisma.ApplicationWhereInput = {
      server: serverWhere,
      ...(q.projectId && { environment: { projectId: q.projectId } }),
    };
    const alertWhere: Prisma.AlertWhereInput = { server: serverWhere };
    const unresolved: Prisma.AlertWhereInput = { ...alertWhere, status: { not: AlertStatus.RESOLVED } };
    const metricWhere: Prisma.MetricWhereInput = { server: serverWhere, recordedAt: { gte: periodStart(q.period) } };
    const projectWhere: Prisma.ProjectWhereInput = q.projectId ? { id: q.projectId } : {};

    const [
      projectsTotal,
      projectsActive,
      environments,
      serversByStatus,
      serversByProvider,
      appsByStatus,
      alertsBySeverity,
      alertsByStatus,
      alertsInPeriod,
      thresholdsActive,
      metricStats,
      metricsUp,
      cpuByServer,
      recentAlerts,
    ] = await Promise.all([
      this.prisma.project.count({ where: projectWhere }),
      this.prisma.project.count({ where: { ...projectWhere, status: 'ACTIVE' } }),
      this.prisma.environment.count({ where: q.projectId ? { projectId: q.projectId } : {} }),
      this.prisma.server.groupBy({ by: ['status'], where: serverWhere, _count: { _all: true } }),
      this.prisma.server.groupBy({ by: ['provider'], where: serverWhere, _count: { _all: true }, orderBy: { provider: 'asc' } }),
      this.prisma.application.groupBy({ by: ['status'], where: appWhere, _count: { _all: true } }),
      this.prisma.alert.groupBy({ by: ['severity'], where: unresolved, _count: { _all: true } }),
      this.prisma.alert.groupBy({ by: ['status'], where: alertWhere, _count: { _all: true } }),
      this.prisma.alert.count({ where: { ...alertWhere, createdAt: { gte: periodStart(q.period) } } }),
      this.prisma.alertThreshold.count({ where: { isActive: true } }),
      this.prisma.metric.aggregate({ where: metricWhere, _count: { _all: true }, _avg: { cpuUsage: true, ramUsage: true } }),
      this.prisma.metric.count({ where: { ...metricWhere, isUp: true } }),
      this.prisma.metric.groupBy({
        by: ['serverId'],
        where: metricWhere,
        _avg: { cpuUsage: true, ramUsage: true },
        orderBy: { _avg: { cpuUsage: 'desc' } },
        take: 5,
      }),
      this.prisma.alert.findMany({
        where: alertWhere,
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { server: { select: { id: true, name: true } } },
      }),
    ]);

    const serverNames = await this.prisma.server.findMany({
      where: { id: { in: cpuByServer.map((c) => c.serverId) } },
      select: { id: true, name: true },
    });
    const servers = toCounts(
      Object.values(ServerStatus),
      serversByStatus.map((r) => ({ key: r.status, count: r._count._all })),
    );
    const applications = toCounts(
      Object.values(AppStatus),
      appsByStatus.map((r) => ({ key: r.status, count: r._count._all })),
    );
    const unresolvedBySeverity = toCounts(
      Object.values(Severity),
      alertsBySeverity.map((r) => ({ key: r.severity, count: r._count._all })),
    );
    const samples = metricStats._count._all;

    return {
      filters: { projectId: q.projectId ?? null, provider: q.provider ?? null, period: q.period },
      counters: {
        projects: { total: projectsTotal, active: projectsActive },
        environments,
        servers: { total: sum(servers), byStatus: servers },
        applications: { total: sum(applications), byStatus: applications },
        alerts: {
          unresolved: sum(unresolvedBySeverity),
          critical: unresolvedBySeverity.CRITICAL,
          inPeriod: alertsInPeriod,
          unresolvedBySeverity,
          byStatus: toCounts(
            Object.values(AlertStatus),
            alertsByStatus.map((r) => ({ key: r.status, count: r._count._all })),
          ),
        },
        thresholdsActive,
      },
      monitoring: {
        samples,
        availability: samples ? round1((metricsUp / samples) * 100) : null,
        avgCpu: metricStats._avg.cpuUsage != null ? round1(metricStats._avg.cpuUsage) : null,
        avgRam: metricStats._avg.ramUsage != null ? round1(metricStats._avg.ramUsage) : null,
      },
      serversByProvider: serversByProvider.map((r) => ({ provider: r.provider, count: r._count._all })),
      topServersByCpu: cpuByServer.map((c) => ({
        serverId: c.serverId,
        serverName: serverNames.find((s) => s.id === c.serverId)?.name ?? `#${c.serverId}`,
        avgCpu: round1(c._avg.cpuUsage ?? 0),
        avgRam: round1(c._avg.ramUsage ?? 0),
      })),
      recentAlerts,
    };
  }

  /** Série temporelle CPU / RAM / disponibilité moyennée sur les serveurs filtrés */
  async usage(q: DashboardQueryDto) {
    const rows = await this.prisma.metric.findMany({
      where: { server: this.serverWhere(q), recordedAt: { gte: periodStart(q.period) } },
      select: { cpuUsage: true, ramUsage: true, isUp: true, recordedAt: true },
      orderBy: { recordedAt: 'asc' },
    });
    return { period: q.period, points: bucketize(rows, q.period) };
  }
}

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
