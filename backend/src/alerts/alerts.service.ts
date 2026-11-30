import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { AlertStatus, AlertThreshold, Metric, MetricType, Prisma, Severity } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AlertsQueryDto } from './dto/alerts-query.dto';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';

export { CreateAlertDto, UpdateAlertDto };

const SEVERITY_RANK: Record<Severity, number> = { INFO: 0, WARNING: 1, CRITICAL: 2 };
const UNRESOLVED: AlertStatus[] = [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED];

// Relations renvoyées avec chaque alerte (noms lisibles pour l'interface)
const ALERT_INCLUDE = {
  server: { select: { id: true, name: true } },
  threshold: { select: { id: true, metricType: true, comparator: true, value: true } },
  acknowledgedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
  resolvedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
} satisfies Prisma.AlertInclude;

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: AlertsQueryDto) {
    const { page, limit, search, status, severity, serverId, from, to } = query;
    const where: Prisma.AlertWhereInput = {
      ...(status && { status }),
      ...(severity && { severity }),
      ...(serverId && { serverId }),
      ...(search && { message: { contains: search, mode: 'insensitive' } }),
      ...((from || to) && {
        createdAt: {
          ...(from && { gte: new Date(from) }),
          ...(to && { lte: new Date(to) }),
        },
      }),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.alert.findMany({
        where,
        include: ALERT_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.alert.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: number) {
    const alert = await this.prisma.alert.findUnique({ where: { id }, include: ALERT_INCLUDE });
    if (!alert) throw new NotFoundException(`Alerte #${id} introuvable`);
    return alert;
  }

  create(dto: CreateAlertDto) {
    return this.prisma.alert.create({ data: dto, include: ALERT_INCLUDE });
  }

  async update(id: number, dto: UpdateAlertDto) {
    await this.findOne(id);
    return this.prisma.alert.update({
      where: { id },
      data: {
        ...dto,
        acknowledgedAt: dto.acknowledgedAt ? new Date(dto.acknowledgedAt) : undefined,
        resolvedAt: dto.resolvedAt ? new Date(dto.resolvedAt) : undefined,
      },
      include: ALERT_INCLUDE,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.alert.delete({ where: { id } });
  }

  // ───────────────────────── Cycle de vie d'un incident ─────────────────────────

  /** Prise en charge : OPEN → ACKNOWLEDGED, trace l'utilisateur et la date */
  async acknowledge(id: number, userId: number) {
    const alert = await this.findOne(id);
    if (alert.status !== AlertStatus.OPEN) {
      throw new BadRequestException(`Seule une alerte ouverte peut être prise en charge (statut actuel : ${alert.status})`);
    }
    return this.prisma.alert.update({
      where: { id },
      data: { status: AlertStatus.ACKNOWLEDGED, acknowledgedById: userId, acknowledgedAt: new Date() },
      include: ALERT_INCLUDE,
    });
  }

  /** Résolution : OPEN ou ACKNOWLEDGED → RESOLVED (la prise en charge est implicite si elle manque) */
  async resolve(id: number, userId: number) {
    const alert = await this.findOne(id);
    if (alert.status === AlertStatus.RESOLVED) {
      throw new BadRequestException('Cette alerte est déjà résolue');
    }
    const now = new Date();
    return this.prisma.alert.update({
      where: { id },
      data: {
        status: AlertStatus.RESOLVED,
        resolvedById: userId,
        resolvedAt: now,
        ...(!alert.acknowledgedAt && { acknowledgedById: userId, acknowledgedAt: now }),
      },
      include: ALERT_INCLUDE,
    });
  }

  // ───────────────────────── Détection automatique ─────────────────────────

  /**
   * Compare une nouvelle mesure aux seuils actifs (globaux + spécifiques au serveur).
   * Pour chaque type de métrique, seul le seuil dépassé le plus grave est retenu.
   * Pas de doublon : si une alerte non résolue existe déjà pour ce serveur et ce type
   * avec une gravité égale ou supérieure, rien n'est créé (escalade WARNING → CRITICAL autorisée).
   */
  async evaluateMetric(metric: Metric) {
    if (!metric.isUp) return []; // serveur injoignable : valeurs CPU/RAM non significatives

    const thresholds = await this.prisma.alertThreshold.findMany({
      where: { isActive: true, OR: [{ serverId: metric.serverId }, { serverId: null }] },
    });
    const created = [];

    for (const type of [MetricType.CPU, MetricType.RAM]) {
      const value = type === MetricType.CPU ? metric.cpuUsage : metric.ramUsage;
      const breached = thresholds
        .filter((t) => t.metricType === type && isBreached(t, value))
        .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
      const worst = breached[0];
      if (!worst) continue;

      const existing = await this.prisma.alert.findFirst({
        where: { serverId: metric.serverId, status: { in: UNRESOLVED }, threshold: { metricType: type } },
        orderBy: { createdAt: 'desc' },
      });
      if (existing && SEVERITY_RANK[existing.severity] >= SEVERITY_RANK[worst.severity]) continue;

      const server = await this.prisma.server.findUnique({ where: { id: metric.serverId }, select: { name: true } });
      const sign = worst.comparator === 'GT' ? '>' : '<';
      const alert = await this.prisma.alert.create({
        data: {
          message: `${type} à ${value} % sur ${server?.name ?? `serveur #${metric.serverId}`} (seuil ${sign} ${worst.value} %)`,
          severity: worst.severity,
          measuredValue: value,
          serverId: metric.serverId,
          thresholdId: worst.id,
        },
      });
      this.logger.warn(`Alerte #${alert.id} [${alert.severity}] ${alert.message}`);
      created.push(alert);
    }
    return created;
  }
}

function isBreached(t: AlertThreshold, value: number) {
  return t.comparator === 'GT' ? value > t.value : value < t.value;
}
