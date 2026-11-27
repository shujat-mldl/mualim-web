export interface HealthChecks {
  supabaseConfigured: boolean;
  serviceRoleConfigured: boolean;
  groqConfigured: boolean;
  distributedRateLimitConfigured: boolean;
}

export interface HealthPayload {
  status: 'ok' | 'degraded';
  environment: string;
  checks: HealthChecks;
  timestamp: string;
}

export interface HealthEvaluationResult {
  httpStatus: 200 | 503;
  payload: HealthPayload;
}

function isNonEmpty(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Evaluates strictly boolean production readiness checks without ever
 * echoing environment variable values, URLs, or key prefixes.
 */
export function evaluateHealthReadiness(
  env: Record<string, string | undefined>,
  timestamp: string = new Date().toISOString()
): HealthEvaluationResult {
  const environment = isNonEmpty(env.NODE_ENV)
    ? (env.NODE_ENV as string).trim()
    : 'development';

  const checks: HealthChecks = {
    supabaseConfigured:
      isNonEmpty(env.NEXT_PUBLIC_SUPABASE_URL) &&
      isNonEmpty(env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    serviceRoleConfigured: isNonEmpty(env.SUPABASE_SERVICE_ROLE_KEY),
    groqConfigured: isNonEmpty(env.GROQ_API_KEY),
    distributedRateLimitConfigured:
      isNonEmpty(env.UPSTASH_REDIS_REST_URL) &&
      isNonEmpty(env.UPSTASH_REDIS_REST_TOKEN),
  };

  const criticalReady =
    checks.supabaseConfigured &&
    checks.serviceRoleConfigured &&
    checks.groqConfigured;

  const isDegraded = environment === 'production' && !criticalReady;

  return {
    httpStatus: isDegraded ? 503 : 200,
    payload: {
      status: isDegraded ? 'degraded' : 'ok',
      environment,
      checks,
      timestamp,
    },
  };
}
