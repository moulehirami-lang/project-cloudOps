// Types alignés sur le schéma Prisma du backend

export type Role = 'ADMIN' | 'DEVOPS' | 'VIEWER';
export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'ARCHIVED';
export type EnvironmentType = 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';
export type ServerStatus = 'ONLINE' | 'OFFLINE' | 'MAINTENANCE';
export type AppStatus = 'RUNNING' | 'STOPPED' | 'DEPLOYING' | 'FAILED';
export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type MetricType = 'CPU' | 'RAM';
export type Comparator = 'GT' | 'LT';
export type Period = '1h' | '24h' | '7d' | '30d';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Team {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  createdAt: string;
}

export interface Environment {
  id: number;
  name: string;
  type: EnvironmentType;
  projectId: number;
  createdAt: string;
}

export interface Server {
  id: number;
  name: string;
  provider: string;
  region: string;
  cpuCores: number;
  ramGb: number;
  storageGb: number;
  ipAddress: string;
  status: ServerStatus;
  environmentId: number | null;
  createdAt: string;
}

export interface Application {
  id: number;
  name: string;
  version: string;
  status: AppStatus;
  serverId: number;
  environmentId: number;
  createdAt: string;
}

export interface Metric {
  id: number;
  serverId: number;
  cpuUsage: number;
  ramUsage: number;
  isUp: boolean;
  recordedAt: string;
}

export interface Alert {
  id: number;
  message: string;
  severity: Severity;
  status: AlertStatus;
  measuredValue: number;
  serverId: number;
  thresholdId: number | null;
  acknowledgedById: number | null;
  resolvedById: number | null;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  server?: { id: number; name: string };
  threshold?: { id: number; metricType: MetricType; comparator: Comparator; value: number } | null;
  acknowledgedBy?: UserRef | null;
  resolvedBy?: UserRef | null;
}

export interface UserRef {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface AlertThreshold {
  id: number;
  metricType: MetricType;
  comparator: Comparator;
  value: number;
  severity: Severity;
  isActive: boolean;
  serverId: number | null;
  server: { id: number; name: string } | null;
  _count?: { alerts: number };
}

/** Point de série temporelle agrégée (GET /metrics/history, /dashboard/usage) */
export interface UsagePoint {
  timestamp: string;
  cpu: number;
  ram: number;
  availability: number;
  samples: number;
}

/** GET /metrics/availability */
export interface ServerAvailability {
  serverId: number;
  serverName: string;
  status: ServerStatus;
  samples: number;
  upSamples: number;
  availability: number | null;
  avgCpu: number | null;
  avgRam: number | null;
  maxCpu: number | null;
  maxRam: number | null;
  lastRecordedAt: string | null;
}

/** GET /dashboard/summary */
export interface DashboardSummary {
  counters: {
    projects: { total: number; active: number };
    environments: number;
    servers: { total: number; byStatus: Record<ServerStatus, number> };
    applications: { total: number; byStatus: Record<AppStatus, number> };
    alerts: {
      unresolved: number;
      critical: number;
      inPeriod: number;
      unresolvedBySeverity: Record<Severity, number>;
      byStatus: Record<AlertStatus, number>;
    };
    thresholdsActive: number;
  };
  monitoring: { samples: number; availability: number | null; avgCpu: number | null; avgRam: number | null };
  serversByProvider: { provider: string; count: number }[];
  topServersByCpu: { serverId: number; serverName: string; avgCpu: number; avgRam: number }[];
  recentAlerts: Alert[];
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}
