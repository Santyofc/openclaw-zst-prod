# Write OpenAPI

## Objetivo

Redactar un contrato OpenAPI pequeno, pegable y seguro.

## Reglas

- no exponer endpoints ambiguos
- no asumir `organization_id` del cliente como verdad
- usar `bearerAuth` cuando aplique
- mantener `operationId` univoco y legible
- usar shapes `success/data/message` y `success/error`

## Checklist

1. confirmar si la accion es segura para Fase 1
2. definir request y response minimos
3. documentar errores esperables
4. revisar nombres y ejemplos
5. validar que el endpoint exista en routing operativo
