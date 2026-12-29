# DECISION: un solo servidor HTTP, sin estado y con token

Fecha: 2026-12-29 (FASE_4)

## Qué había

Cada sesión de Claude abría su propia copia por stdio (`ssh mac-mini docker run …`). El 2026-12-29 había 19 copias
encendidas y ninguna usada. El modo HTTP existía, pero con un solo transporte para todo el proceso: probado ese día con 19
clientes a la vez, aceptó 1 y rechazó 18 con 400.

## Qué se hizo y por qué

- **Se copió `src/http/` de ladder-lab**, que atiende así desde el 2026-11-05. Probado el 2026-12-29: 19 clientes a la vez
  contra su única copia, los 19 bien.
- **Sin estado, en vez del mapa de sesiones de la D2 de FASE_4.** Cada petición lleva su servidor MCP y su transporte. No hay
  sesiones que vencer ni que se pierdan al reiniciar, y la versión 2026-07-28 del estándar MCP eliminó las sesiones.
  - Consecuencia: sin avisos iniciados por el servidor, y `GET /mcp` responde 405. Ninguna tool los usa.
- **Los servicios se crean una vez por proceso** y se comparten entre peticiones. `startJobs` también corre una vez.
- **El token es obligatorio en HTTP**: sin `MCP_AUTH_TOKEN` de 32 caracteres o más, el proceso no arranca.
- **`MCP_HOST` es `127.0.0.1` por defecto.** En el contenedor es `0.0.0.0` y el compose publica el puerto solo en
  `127.0.0.1`; a la tailnet llega por `tailscale serve`.
- **stdio sigue disponible** para desarrollo y para quien instale el paquete en una sola máquina.

## Qué queda abierto

- No hay límite de intentos con token malo: los rechazos quedan en el log, sin el token.
