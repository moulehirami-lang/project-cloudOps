import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression, SchedulerRegistry } from '@nestjs/schedule';
import { ServerStatus } from '@prisma/client';
import { round1 } from '../../common/utils/period';
import { PrismaService } from '../../prisma/prisma.service';
import { MetricsService } from '../metrics.service';

/**
 * Collecte simulée des métriques (autorisée par le cahier des charges).
 *  - toutes les SIMULATION_INTERVAL_MS (30 s par défaut) : une mesure par serveur
 *  - serveur ONLINE : CPU/RAM en marche aléatoire + pics occasionnels (déclenchent des alertes)
 *  - serveur OFFLINE : mesure « injoignable » (isUp = false), ce qui fait baisser la disponibilité
 *  - serveur MAINTENANCE : pas de mesure
 *  - chaque nuit : purge des mesures plus anciennes que METRICS_RETENTION_DAYS (30 jours)
 */
@Injectable()
export class MetricsSimulatorService implements OnModuleInit {
  private readonly logger = new Logger(MetricsSimulatorService.name);
  private readonly last = new Map<number, { cpu: number; ram: number }>();
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricsService,
    private readonly config: ConfigService,
    private readonly scheduler: SchedulerRegistry,
  ) {}

  onModuleInit() {
    if (this.config.get('SIMULATION_ENABLED', 'true') === 'false') {
      this.logger.log('Simulation des métriques désactivée (SIMULATION_ENABLED=false)');
      return;
    }
    const interval = Number(this.config.get('SIMULATION_INTERVAL_MS', 30_000));
    this.scheduler.addInterval('metrics-simulation', setInterval(() => this.tick(), interval));
    this.logger.log(`Simulation des métriques active : une mesure par serveur toutes les ${interval / 1000} s`);
  }

  /** Génère une mesure pour chaque serveur (ou un seul) et déclenche l'évaluation des seuils */
  async tick(serverId?: number) {
    // Évite qu'une collecte planifiée démarre avant la fin de la précédente
    const scheduled = serverId === undefined;
    if (scheduled && this.running) return { metrics: [], alerts: [] };
    if (scheduled) this.running = true;
    try {
      const servers = await this.prisma.server.findMany({
        where: { status: { not: ServerStatus.MAINTENANCE }, ...(serverId && { id: serverId }) },
        select: { id: true, status: true },
      });
      const results = [];
      for (const s of servers) {
        results.push(await this.metrics.create(await this.next(s.id, s.status)));
      }
      const alerts = results.flatMap((r) => r.triggeredAlerts);
      return { metrics: results.map(({ triggeredAlerts: _t, ...m }) => m), alerts };
    } catch (e) {
      this.logger.error(`Échec de la simulation : ${(e as Error).message}`);
      throw e;
    } finally {
      if (scheduled) this.running = false;
    }
  }

  private async next(serverId: number, status: ServerStatus) {
    if (status === ServerStatus.OFFLINE) {
      return { serverId, cpuUsage: 0, ramUsage: 0, isUp: false };
    }

    let prev = this.last.get(serverId);
    if (!prev) {
      const m = await this.prisma.metric.findFirst({ where: { serverId, isUp: true }, orderBy: { recordedAt: 'desc' } });
      prev = { cpu: m?.cpuUsage ?? 40, ram: m?.ramUsage ?? 55 };
    }

    // Marche aléatoire avec rappel vers une charge « normale » (CPU 40 %, RAM 55 %)
    const walk = (v: number, mean: number) => clamp(v + (mean - v) * 0.15 + (Math.random() - 0.5) * 16);
    let cpu = walk(prev.cpu, 40);
    let ram = walk(prev.ram, 55);
    // Pic ponctuel (~4 % des mesures) pour illustrer le déclenchement d'alertes
    if (Math.random() < 0.04) cpu = 86 + Math.random() * 13;
    if (Math.random() < 0.02) ram = 91 + Math.random() * 8;

    const next = { cpu: round1(cpu), ram: round1(ram) };
    this.last.set(serverId, next);
    return { serverId, cpuUsage: next.cpu, ramUsage: next.ram, isUp: Math.random() > 0.01 };
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async purgeOldMetrics() {
    const days = Number(this.config.get('METRICS_RETENTION_DAYS', 30));
    const { count } = await this.prisma.metric.deleteMany({
      where: { recordedAt: { lt: new Date(Date.now() - days * 86_400_000) } },
    });
    if (count) this.logger.log(`${count} mesure(s) de plus de ${days} jours supprimée(s)`);
  }
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));
