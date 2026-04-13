# Create Cron

## Objetivo

Definir un cron job seguro, observable y sin duplicados.

## Entradas minimas

- `id`
- `owner`
- `agent`
- `schedule`
- `prompt`
- `timeoutSeconds`
- `notifyPolicy`

## Checklist

1. verificar que no exista un cron equivalente
2. validar owner tecnico
3. confirmar que la tarea sea idempotente o segura de repetir
4. asegurar timeout razonable
5. registrar si notifica a canal o ejecuta en silencio
