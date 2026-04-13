# Create Hook

## Objetivo

Crear hooks de ciclo de vida pequenos, auditables e idempotentes.

## Reglas

- no efectos secundarios ocultos
- logs simples y trazables
- sin secretos hardcodeados
- tolerante a ejecuciones repetidas

## Salida esperada

- nombre del hook
- trigger
- side effects declarados
- archivo `.sh` listo para instalar
