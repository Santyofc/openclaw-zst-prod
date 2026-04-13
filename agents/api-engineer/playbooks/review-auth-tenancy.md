# Review Auth And Tenancy

## Checklist

1. el JWT solo identifica al usuario
2. la organizacion activa se valida contra memberships reales
3. no hay bypass de RLS
4. no se usa `service_role` en frontend
5. si hay creacion delicada, considerar `X-Idempotency-Key`
