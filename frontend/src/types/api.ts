export interface HealthResponse {
  status: 'healthy' | 'unhealthy' | 'degraded';
  app_name: string;
  environment: string;
  debug: boolean;
}

export interface DbHealthResponse {
  database: {
    status: 'connected' | 'disconnected';
    ping?: number;
    error?: string;
  };
  configured_url: string;
}

export interface SystemStatus {
  backend: 'online' | 'offline' | 'checking';
  database: 'connected' | 'disconnected' | 'unknown';
  appName: string;
  environment: string;
  lastChecked: string | null;
}

