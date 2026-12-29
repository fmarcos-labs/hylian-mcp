# FASE 4: UN SOLO SERVIDOR PARA TODAS LAS SESIONES, Y EL RELOJ CORRE UNA VEZ

**Destraba**: que abrir 5 sesiones de Claude no levante 5 copias de hylian-mcp en el Mac Mini, ni corra 5 veces la
sincronización diaria y el respaldo semanal.
**Estado**: rama `feat/un-solo-servidor`, código y pruebas listos (2026-12-29); falta publicar
**Tipo**: infra
**Dependencias**: ninguna
**Fuente**: Freddy, 2026-11-14: «¿no es solo un MCP como singleton que responde a cualquier agente?… puedo tener miles de
clientes conectados a un solo MCP… tenemos que pensar en cómo mantenerlo sostenible y eficiente en recursos»

## El hueco, medido

Medido el 2026-11-13 y el 2026-11-14. Las líneas citadas son del código de entonces (`a270de9`):

- **Cada sesión arranca su propia copia.** El cliente se configura por stdio:
  `ssh mac-mini docker run -i --rm … hylian-mcp:local`, en `~/.claude.json` §mcpServers.hylian-mcp. Con stdio cada
  cliente es dueño de su proceso: con 3 sesiones abiertas había 3 contenedores.
- **Cada copia prende el reloj.** `startJobs` corre en todas (`src/main.ts:53`), y en producción los jobs se activan
  (`src/jobs/index.ts:22`). `daily-sync` y `weekly-backup` corrían 3 veces.
- **El modo HTTP ya existe, pero atiende a un solo cliente.** `src/main.ts:14-46` crea **un**
  `StreamableHTTPServerTransport` con `sessionIdGenerator`. Ese transporte con estado lleva una sola sesión, así que el
  segundo cliente choca. Además solo acepta `POST /mcp` (sin `GET` ni `DELETE`) y no pide token.
- El patrón bueno ya corre en el Mac Mini: ladder-lab sirve su MCP por HTTP en `:8446/mcp`, con token, como un solo
  servicio.

## Las decisiones

### D1 · Un contenedor siempre encendido, por HTTP; los clientes se conectan por URL — 2026-11-14 `[código]`

- Un servicio en compose con `restart: unless-stopped`, en `127.0.0.1`, publicado con `tailscale serve` en su propio
  puerto HTTPS (`:8447`, el siguiente libre).
- El cliente pasa de `ssh … docker run` a `{"type":"http","url":"https://mac-mini-server…:8447/mcp"}` con su token,
  igual que ladder-lab.

### D2 · Sin estado; el reloj, una vez por proceso — 2026-11-14, corregida el 2026-12-29 `[código]`

- La primera versión proponía un mapa `sessionId → transporte`. Se reemplazó por el modo sin estado de ladder-lab:
  `docs/decisions/DECISION_TRANSPORTE_HTTP.md`.
- `startJobs` queda donde está: con un solo proceso, corre una sola vez.

### D3 · Token como ladder-lab — 2026-11-14 `[código]`

Va en `Authorization: Bearer`, el valor en el `.env` del Mac Mini (600) y en `settings.local`/`~/.claude.json` del
cliente. Sin token la respuesta es 401, y eso se prueba mandando basura (§12).

## Abierto

- **2026-12-29 · Arreglo puente, sin tocar código.** Había 19 copias encendidas, una por sesión de Claude, y ninguna usada.
  - El PC registra hylian-mcp detrás de `~/bin/mcp-perezoso` (`~/.local/bin/hylian-mcp-wrapper`): la copia se abre en la
    primera llamada y se cierra con la sesión.
  - En el Mac Mini, el contenedor fijo `hylian-mcp-reloj` (stdio, sin puerto) corre `daily-sync` y `weekly-backup`. Antes
    dependían de que hubiera una sesión abierta: falta el respaldo del 2026-12-20.
  - El deploy no recrea `hylian-mcp-reloj`: tras publicar una imagen nueva hay que recrearlo a mano.
  - Al publicar esta FASE se retiran los dos: el wrapper del PC y `hylian-mcp-reloj`. Si el reloj queda encendido junto al
    servicio, la sincronización y el respaldo corren dos veces.

## Tareas

- [x] **Tarea 1** · `src/http/` sin estado (D2). Test con dos clientes simultáneos que listan tools. En rojo con el código
      anterior: 19 clientes, 18 rechazados. Con el nuevo: 19 de 19.
- [x] **Tarea 2** · token (D3), con test de 401 y de 200.
- [ ] **Tarea 3** · `deploy/docker-compose.yml` y el paso «Servicio arriba» del workflow: escritos. Falta en el Mac Mini:
      `MCP_AUTH_TOKEN` en el `.env` (antes del push), `tailscale serve --https=8447` y retirar `hylian-mcp-reloj`.
- [ ] **Tarea 4** · cliente: `~/.claude.json` del ThinkPad pasa a HTTP. El nodo «hylian-mcp» del grafo (Mis máquinas →
      Mac Mini) dice la URL.
- [ ] **Tarea 5** · README y `docs/decisions/DECISION_DEPLOY_MAC_MINI.md`: stdio queda solo para desarrollo local.

## Criterios de Aceptación

- [ ] 1 · Con 3 sesiones de Claude abiertas, `docker ps` en el Mac Mini muestra **un** contenedor de hylian-mcp.
- [ ] 2 · En un día, el log muestra `daily-sync` **una** vez.
- [ ] 3 · Sin token: 401; con token basura: 401.

## QA

- [ ] Listo para PR
- [ ] Mergeado
- [ ] Adoptado
