# CLAUDE.md — CotizaConstruct

Plataforma centralizada de cotizaciones, análisis con IA y adjudicación de proveedores para empresas constructoras y obras (según `metadata.json`). Decide Felipe Vicencio.

## Comandos

```bash
bun install        # inferido de `bun.lock` (no hay README que lo diga): por confirmar; también en cada worktree nuevo
bun run lint       # `tsc --noEmit`: es el typecheck; no hay linter aparte
bun run build      # `vite build` + esbuild de `server.ts` a `dist/server.cjs`
bun run dev        # `tsx server.ts`: Express con Vite en modo middleware
bun run start      # `node dist/server.cjs`, después del build
```

Tests: no hay (ni script ni framework de test en `package.json`); tampoco comando para un solo archivo de test.

CI: no hay (`.github/workflows/` no existe). Antes de dar algo por terminado, `lint` y `build` terminan sin errores y su salida va en el PR.

## Trampas y decisiones

- Si falta `GEMINI_API_KEY` o la llamada a Gemini falla, `POST /api/analyze-quote` y `POST /api/executive-recommendation` responden igual, con datos heurísticos inventados en `server.ts` (proveedor, RUT, contacto, folio). Una respuesta correcta no prueba que el análisis con IA funcionó: mira el campo `engine` de la respuesta y `hasApiKey` en `GET /api/health`.
- La interfaz arranca con datos de ejemplo de `src/data/mockData.ts`; no son datos reales.
- El puerto está fijo en `server.ts` (3000); no se lee de una variable de entorno.
- `server.ts` carga `.env` con dotenv. Las variables están en `.env.example` (`GEMINI_API_KEY`, `APP_URL`); `.env*` está en `.gitignore`.
- `firebase-applet-config.json` está versionado y lo importa `src/services/googleAuth.ts` (configuración web de Firebase y cliente OAuth). No se edita ni se reemplaza sin aprobación.
- El inicio de sesión con Google pide permisos amplios de Drive (`GOOGLE_DRIVE_SCOPES` en `src/services/googleAuth.ts`). Cambiarlos es un contrato público: se pregunta.
- El `name` de `package.json` es `react-example` (viene del andamiaje); el nombre del producto está en `metadata.json`.
- `vite.config.ts` trae un plugin y opciones de HMR del andamiaje de AI Studio con la marca «Do not modify»: no se tocan sin pedirlo.
- Versión de runtime: por confirmar (no hay `.nvmrc` ni `engines`).
- Despliegue: `.env.example` menciona AI Studio y una URL de Cloud Run inyectadas en tiempo de ejecución; el procedimiento real no está en el repo: por confirmar.

## Fuente de verdad

No hay specs, ADRs ni README en el repo. Dónde viven las decisiones de producto: por confirmar.

## Alcance y autonomía en este repo

- Sin preguntar: leer, editar, ramas (prefijos: por confirmar), commits, push de la rama de trabajo, PR en borrador, verificaciones.
- Requiere aprobación de Felipe Vicencio: fusionar a `main`, despliegues, secretos y proveedores externos (Gemini, Firebase, Google Drive), permisos de OAuth, dependencias nuevas.
- Nunca: push a `main`, force-push, `--admin`, saltar checks o hooks, leer o commitear `.env`.

## Qué se impone solo (y qué no)

- CI: no hay.
- Protección de la rama principal: por confirmar.
- Permisos del repo (`.claude/settings.json`): no existe el archivo; nada bloqueado.
- Hooks locales: ninguno versionado.
- Solo texto (depende del agente): alcance, verificar antes de usar, nivel de terminado y cierre.

## Reglas comunes

Copia de las reglas generales (`~/.claude/CLAUDE.md` en los Mac de Felipe), porque las sesiones en la nube solo leen este archivo. Lo específico de este repo, arriba, manda sobre esta sección.

- Al empezar: `git fetch` y una rama creada desde la rama principal actualizada. Repite el pedido en una línea: qué harás y qué no, y con qué motivo si harás algo distinto.
- Alcance: haz exactamente lo pedido; lo no pedido se propone en una línea al cierre. Una sesión, un frente, una rama. Una decisión de producto abierta se pregunta una vez, con tu opción recomendada, antes de escribir código.
- Verificar antes de usar: toda función, ruta, columna, variable de entorno, flag o recurso se abre en su fuente antes de usarlo; lo que no abriste no lo escribas. «No lo encontré» no es «no existe»: busca por tres vías y di dónde. Ningún recurso se da por existente en otro entorno. Comentarios y documentación describen lo que el código hace hoy. Las cifras salen de un comando que muestras; lo estimado se dice.
- Antes de codificar: un cambio no trivial lleva plan con criterios de aceptación comprobables; la lógica crítica, test primero con rojo mostrado y referencia independiente de la implementación. Si el plan no sirve, detente y dilo.
- Autonomía: sin preguntar, leer, editar, ramas, commits, push de tu rama, PR en borrador y poner la rama al día con un merge de la principal. Pregunta una vez, con tu opción recomendada, por contratos públicos, migraciones que tocan datos, dependencias nuevas y deuda deliberada. Nunca, salvo que este archivo lo autorice: push a la rama principal, force-push, `--admin`, `--no-verify` u otra forma de saltar checks, fusionar, desplegar a producción, aplicar infraestructura o escribir en bases de producción, leer o escribir secretos. Lo que `.claude/settings.json` bloquea no se intenta por otra vía (`git -C`, `sh -c`, la API de GitHub).
- Bloqueo: unos 4 intentos con enfoques distintos; después detente y escala con qué probaste y qué falló. No cierres un turno con una pregunta si puedes seguir con lo que no depende de la respuesta.
- Trabajo en paralelo: una sesión por worktree (`claude -w <nombre>`); en un checkout nuevo corre primero el comando de instalación.
- Terminado: declara el nivel con evidencia (código: los comandos de verificación de arriba corridos en el momento; main: fusionado con los checks en verde; staging, si existe; prod: criterio comprobado con un dato real). Antes de declarar código, pide una revisión independiente (`/code-review` o un subagente que no escribió el cambio), contrastada con la spec si existe. Sin placeholders, `TODO` ni `catch` que traguen errores; un test que no puede fallar no es evidencia.
- Comunicación: en español; evidencia antes que narrativa; lo inferido se marca como inferido; una violación de estas reglas se declara.
- Cierre: cada entrega termina con este bloque y nada después:

      ## Cierre
      - Pedido: <una línea>
      - Hecho: <qué quedó, con PR o commit>
      - Nivel: código | main | staging | prod verificado
      - Evidencia: <comando y resultado, o enlace>
      - Sin verificar: <lista, o «nada»>
      - Te toca: <una decisión con mi opción recomendada, o «nada»>
