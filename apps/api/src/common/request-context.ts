import { randomUUID } from 'node:crypto';

export interface RequestContext {
  tenantId: string;
  correlationId: string;
}

export function buildRequestContext(
  headers: Record<string, string | string[] | undefined>,
  defaultTenantId: string,
): RequestContext {
  const rawTenantId = headers['x-tenant-id'];
  const rawCorrelationId = headers['x-correlation-id'];

  return {
    tenantId:
      (Array.isArray(rawTenantId) ? rawTenantId[0] : rawTenantId) || defaultTenantId,
    correlationId:
      (Array.isArray(rawCorrelationId) ? rawCorrelationId[0] : rawCorrelationId) ||
      randomUUID(),
  };
}

