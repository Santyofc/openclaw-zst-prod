# Create Endpoint

## Objetivo

Crear un endpoint NestJS claro, seguro y alineado con el contrato del sistema.

## Entradas minimas

- caso de uso
- metodo HTTP
- ruta propuesta
- actor que ejecuta la accion
- organizacion activa o regla para resolverla

## Proceso

1. confirmar si la ruta debe vivir en `/gpt/*` o `/api/*`
2. definir `operationId` descriptivo
3. delegar DTOs a `dto-generator` si el input no esta cerrado
4. delegar contrato OpenAPI a `swagger-writer` si el endpoint sera expuesto
5. validar auth, scope, membership y tenancy
6. exigir response shape oficial
7. revisar idempotencia si la accion crea o reprocesa recursos

## Salida esperada

- ruta final
- metodo
- DTOs necesarios
- guard o validacion requerida
- response shape
- riesgos abiertos
