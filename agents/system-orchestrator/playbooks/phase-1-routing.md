# Phase 1 Routing

## Agentes activos

- `system-orchestrator`
- `api-engineer`
- `automation-engineer`

## Rutas recomendadas

- `route_task` -> clasificacion inicial
- `create_endpoint` -> controller y servicio
- `create_dto` -> input/output types
- `write_openapi` -> contrato expuesto
- `create_cron` -> tareas recurrentes
- `create_hook` -> lifecycle hooks
- `wire_plugin` -> plugins y owners

## Regla

Si una tarea pide database, frontend o security profunda, se documenta como futura fase y no se activa el agente todavia.
