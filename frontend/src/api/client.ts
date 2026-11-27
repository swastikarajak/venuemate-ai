import type { HealthResponse, DbHealthResponse, SystemStatus } from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status: ${response.status}`);
  }
  return response.json();
}

export async function fetchDbHealth(): Promise<DbHealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health/db`);
  if (!response.ok) {
    throw new Error(`DB health check failed with status: ${response.status}`);
  }
  return response.json();
}

export async function getSystemStatus(): Promise<SystemStatus> {
  try {
    const health = await fetchHealth();
    let dbStatus: 'connected' | 'disconnected' | 'unknown' = 'unknown';
    try {
      const dbHealth = await fetchDbHealth();
      dbStatus = dbHealth.database.status;
    } catch {
      dbStatus = 'disconnected';
    }

    return {
      backend: health.status === 'healthy' ? 'online' : 'offline',
      database: dbStatus,
      appName: health.app_name,
      environment: health.environment,
      lastChecked: new Date().toLocaleTimeString(),
    };
  } catch (err) {
    return {
      backend: 'offline',
      database: 'disconnected',
      appName: 'VenueMate AI',
      environment: 'unknown',
      lastChecked: new Date().toLocaleTimeString(),
    };
  }
}
