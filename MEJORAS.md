# Plan de Mejora — Bersulm Backend

Basado en las skills: `nodejs-backend-patterns`, `nodejs-best-practices`, `nodejs-express-server`.

---

## ✅ Fase 1 — Críticas (Seguridad y Estabilidad)

| # | Tarea | Estado |
|---|-------|--------|
| 1 | `express-mongo-sanitize` + `hpp` + `compression` | ✅ |
| 2 | Fix CORS cuando `ALLOWED_ORIGINS` vacío | ✅ |
| 3 | Inyectar `BcryptService` en `LoginUseCase` (salt 12) | ✅ |
| 4 | Unificar response format (`status` → `success`) en todos los controllers | ✅ |
| 5 | Reemplazar `console.log` por pino en `RaffleCron.js` + `errorHandler.js` | ✅ |
| 6 | Fix graceful shutdown (race condition + timeout 30s + exitCode) | ✅ |
| 7 | Eliminar `morgan` (obsoleto) de dependencias | ✅ |
| 8 | Request ID middleware con `uuid` (`x-request-id` header) | ✅ |

## ✅ Fase 2 — Calidad y DX

| # | Tarea | Estado |
|---|-------|--------|
| 9 | ESLint + Prettier + scripts `lint`/`lint:fix`/`format`/`format:check` | ✅ |
| 10 | Husky + lint-staged pre-commit hooks | ✅ |
| 11 | Validación `express-validator` en rutas faltantes (PUT/DELETE, gallery, loyalty, spin) | ✅ |
| 12 | Paginación en `getUserAppointments` con `ApiResponse.paginated` | ✅ |
| 13 | Tests: 6 suites, 23 tests (unitarios + integración) | ✅ |
| 14 | CI pipeline con GitHub Actions (lint + test en push/PR) | ✅ |
| 15 | Dockerfile + docker-compose + .dockerignore | ✅ |

## ✅ Fase 3 — Documentación y Monitoreo

| # | Tarea | Estado |
|---|-------|--------|
| 16 | Swagger/OpenAPI docs en `/api/v1/docs` | ✅ |
| 17 | Health check mejorado (DB ping, uptime, memoria, degraded state) | ✅ |
| 18 | `compression` middleware (gzip responses) | ✅ |
| 19 | Request ID con `uuid` para tracing | ✅ |
| 20 | `.gitignore` completo + `.env.example` actualizado | ✅ |

## ✅ Fase 4 — Nice-to-Have

| # | Tarea | Estado |
|---|-------|--------|
| 21 | File upload: `multer` + Cloudinary para galería | ✅ |
| 22 | WebSockets: `socket.io` con eventos de appointments, raffles, loyalty | ✅ |
| 23 | Índices en `ServiceModel` (`category + isActive`, `order`) | ✅ |
| 24 | Cobertura de tests (`jest --coverage`) | ✅ |
| 25 | Fix `import.meta.url` cross-platform en `seed.js` | ✅ |
| 26 | Dead code cleanup: `findAvailableSlots()` duplicado eliminado | ✅ |

---

## ✅ Fase 5 — Correcciones de seguridad críticas antes del despliegue

# TAREA: Correcciones de seguridad críticas antes del despliegue
# PROYECTO: bersulm-backend (Node 22 + Express 5 + Mongoose, ES Modules, hexagonal)
# ARQUITECTURA: Controller → UseCase → Repository Interface → Mongo Repo (container.js). No instalar dependencias.

## 1. Registro sin escalada de privilegios (CRÍTICO)
- src/domains/auth/infrastructure/AuthController.js → register(): NO leer `role` del body.
- src/domains/auth/application/RegisterUseCase.js: eliminar el parámetro `role`; el rol SIEMPRE es 'client'
  (memberCode siempre se genera).
- validators.js validateRegister: añadir body('role').not().exists().withMessage('No permitido') y límites:
  name máx 60, phone máx 20, password 6–72, email máx 120.
- Test: register con { role: 'admin' } → 400 y no crea admin.

## 2. Socket.io autenticado y sin datos personales (CRÍTICO)
src/shared/infrastructure/socket/SocketManager.js:
- io.use((socket, next) => …): leer socket.handshake.auth.token; si existe, verificar con JwtService.verifyAccessToken;
  guardar socket.data.user = { id, role }. Sin token → conexión anónima permitida (solo eventos públicos).
  Token inválido → next(new Error('unauthorized')).
- En 'connection': socket.join('global'); si hay usuario: socket.join(`user:${id}`); si role === 'admin': socket.join('admins').
- ELIMINAR el handler 'join-user' (nadie puede unirse a la sala de otro).
- CORS del socket: misma lista que Express (env.ALLOWED_ORIGINS.split(',').map(s => s.trim()).filter(Boolean)).
- Eventos de citas (created, cancelled, confirmed, completed, cancelled-by-admin):
  · a 'admins': objeto mínimo { _id, date, time, status, serviceName, clientName }.
  · a `user:${userId}`: { _id, date, time, status, serviceName }.
  · NUNCA emitir citas a 'global' ni incluir email/teléfono.
- raffle:* y appearance:updated siguen en 'global' (datos públicos ya enmascarados).

## 3. Proxy de confianza y rate limit (CRÍTICO)
src/app.js:
- Al inicio: app.set('trust proxy', env.TRUST_PROXY) con TRUST_PROXY en config/env.js:
  numérico desde process.env.TRUST_PROXY, por defecto 2 en production (Vercel + Render) y 0 en desarrollo.
- apiLimiter: max 600 en producción por 15 min (la SPA hace muchas llamadas); authLimiter solo para /auth/login y
  /auth/register: 10 por minuto. Mensajes en español.
- ALLOWED_ORIGINS: split + trim + filter(Boolean). Quitar la lista fija muerta de app.js.
- Desactivar /api/v1/docs cuando NODE_ENV === 'production'.
- Añadir TRUST_PROXY=2 y ALLOWED_ORIGINS con el dominio de Vercel a .env.example (comentado).

## 4. authMiddleware estable
src/shared/middlewares/auth.middleware.js:
- Separar errores: jwt.verify falla → 401; error de base de datos al buscar el usuario → 503
  { success:false, message:'Servicio no disponible, intenta de nuevo' } (NO 401, para no cerrar sesión).
- Usuario bloqueado → 403 con code: 'ACCOUNT_BLOCKED'.
- req.user debe incluir name (del token): { id, email, role, name }.
- Limitar userStatusCache a 5000 entradas (borrar la más antigua al superar).

## 5. Refresh token
AuthController.refreshToken: buscar por decoded.id (no por email); si user.isActive === false → 403 code 'ACCOUNT_BLOCKED'.
Incluir name en el payload de los nuevos tokens (igual que LoginUseCase).

## RESTRICCIONES
- No cambiar rutas ni formatos de respuesta HTTP existentes (salvo los códigos indicados).
- No tocar reservas, fidelidad ni sorteos fuera de lo indicado.

## VERIFICACIÓN
1. `npm run lint` y `npm test` en verde; `npm run dev` arranca.
2. POST /auth/register con role:'admin' → 400.
3. Un cliente conectado por socket NO recibe citas de otros; el admin sí (sin email/teléfono).
4. Con `TRUST_PROXY=2` el rate limit se aplica por usuario (header RateLimit en la respuesta).
5. Apagar Mongo un momento con sesión iniciada → 503, no 401.
6. Lista de archivos modificados.

---

## ✅ Fase 6 — Reservas robustas y manejo de errores consistente

# TAREA: Reservas robustas y manejo de errores consistente
# PROYECTO: bersulm-backend. Respetar arquitectura hexagonal. No instalar dependencias.

## 1. Validación al crear cita
- validators.js validateCreateAppointment: serviceId isMongoId; date con formato YYYY-MM-DD y fecha real;
  time con formato HH:mm.
- CreateAppointmentUseCase (reglas de negocio, usando APP_TIMEZONE y todayInTimezone):
  · time debe estar en generateSlots() → 400 'Horario no válido'.
  · No permitir fecha/hora pasada (hoy: hora > ahora + 15 min) → 400 'No puedes reservar en un horario pasado'.
  · Máximo 60 días hacia adelante → 400.
  · El servicio debe existir y estar activo → 404/400.
- GetAvailableSlotsUseCase: validar date; si es hoy, excluir slots ya pasados (+15 min) según APP_TIMEZONE.
- Crear src/shared/domain/timezone.js con nowInTimezone(tz) → { date:'YYYY-MM-DD', time:'HH:mm' } (Intl) y
  reutilizarlo aquí y en statsByUserIds/statsForUser.

## 2. Cancelación con zona horaria correcta
CancelAppointmentUseCase: comparar `${date}T${time}` (string) contra nowInTimezone (string), NO new Date(...).

## 3. Cambio de estado atómico (evita doble visita)
- IAppointmentRepository + Mongo: updateStatusIfCurrent(id, expectedStatus, newStatus) usando
  findOneAndUpdate({ _id, status: expectedStatus }, { $set: { status } }, { new: true }).
- UpdateAppointmentStatusUseCase: usarlo; si devuelve null → 409 'La cita ya fue actualizada'. Solo si devuelve el doc
  se suma la visita. Mismo patrón para cancel-admin y cancelación del cliente.

## 4. Validar ids en todas las rutas con :id
Usar param('id').isMongoId() (crear validateMongoIdParam reutilizable) en: appointments PATCH /:id/status,
/:id/cancel-admin, PUT /:id/cancel; services GET/PUT/DELETE /:id; reviews PATCH /:id/status, DELETE /:id;
gallery PUT/DELETE /:id; rewards PUT/DELETE /:id; loyalty POST /visit (body userId isMongoId).

## 5. Manejo de errores y logs
- errorHandler.js: mapear mongoose CastError → 400 'Identificador inválido'; MulterError LIMIT_FILE_SIZE → 413
  'La imagen supera el tamaño permitido'; error de fileFilter → 400.
- Crear src/shared/infrastructure/http/sendError.js: sendError(res, req, error) que:
  · si error.statusCode (DomainError) → responde con su mensaje;
  · si es CastError → 400;
  · si no → req.log.error({ err: error }) y responde 500 'Error interno del servidor' (sin exponer error.message).
- Reemplazar en TODOS los controllers el bloque catch actual por sendError(res, req, error).
- Errores de validación de negocio lanzados como `new Error(...)` (UpdateProfileUseCase, UpdateAvatarUseCase,
  RevealCardUseCase, InitMinigameUseCase) → cambiarlos a ValidationError/NotFoundError de DomainError.

## 6. Índice
AppointmentModel: appointmentSchema.index({ userId: 1, date: -1 }).

## RESTRICCIONES
- No cambiar los formatos de respuesta exitosos ni las rutas.

## VERIFICACIÓN
1. `npm run lint` y `npm test` en verde (añadir tests: cita en el pasado → 400; hora '03:00' → 400;
   doble completado → 1 sola visita; cancelación respeta America/Bogota).
2. GET /services/abc → 400 (no 500). Subir imagen de 10 MB → 413.
3. Un error 500 aparece en el log con requestId.
4. Lista de archivos modificados.

---

## ✅ Fase 7 — Estabilidad de fidelidad, validadores pendientes y configuración de despliegue

# TAREA: Estabilidad de fidelidad, validadores pendientes y configuración de despliegue
# PROYECTO: bersulm-backend. No instalar dependencias.

## 1. Fidelidad sin actualizaciones perdidas
- LoyaltyCardModel: activar optimistic concurrency (schema option optimisticConcurrency: true) o añadir
  campo `version` y en MongoLoyaltyRepository.update usar findOneAndUpdate({ _id, version }, { $set: …, $inc: { version: 1 } }).
  Si devuelve null → lanzar ConflictError (409 'La tarjeta cambió, intenta de nuevo').
- RevealCardUseCase: condición extra status === 'reward_pending' en el filtro del update (dos reveals simultáneos → solo uno gana).
- UseRewardUseCase: actualizar con $set del elemento concreto (arrayFilters por rewardId y usedAt null), no reescribir todo.

## 2. Validadores faltantes (express-validator en validators.js)
- PUT /auth/profile: name 2–60, phone máx 20 (opcional).
- PUT /auth/password: currentPassword requerido, newPassword 6–72.
- POST /reviews: rating int 1–5, comment 10–500, appointmentId opcional isMongoId.
- PATCH /reviews/:id/status: action isIn(['approve','reject']).
- PATCH /appointments/:id/status: status isIn(['confirmed','completed']).
- PATCH /appointments/:id/cancel-admin: reason opcional máx 500.
- PUT /gallery/:id: campos permitidos con longitudes máximas.

## 3. Reseñas con nombre real
ReviewController.create: authorName = req.user.name (ya viene del Prompt 1); si no existe, buscar el usuario por
repositorio. Quitar authorAvatar base64 (guardar null o la URL si existe).
Mover la construcción de los use cases de reseñas al container.js (sin new Mongo…Repository en el controller).

## 4. Despliegue
- Dockerfile: `npm ci --omit=dev`, no copiar jest.config.js, usuario no root (USER node).
- .github/workflows/ci.yml: quitar continue-on-error del lint.
- server.js: en 'unhandledRejection' registrar y NO dejar el proceso en estado dudoso (mantener exitCode, pero loguear con
  requestId si existe). Verificar que SIGTERM cierre también io (socket) antes de Mongo.
- BackfillMemberCodesUseCase: no importar middlewares; SetClientStatusUseCase debe invalidar la caché a través de un
  puerto (IUserStatusCache) inyectado desde container.js en vez de importar auth.middleware.

## VERIFICACIÓN
1. `npm run lint` y `npm test` en verde (tests: dos reveals concurrentes → un solo premio; review con rating 7 → 400).
2. Las reseñas nuevas muestran el nombre del cliente.
3. `docker build` OK.
4. Lista de archivos modificados.

---

## ✅ Fase 8 — Dominio "league" (Liga Bersulm) — núcleo: puntos automáticos, manuales y ranking mensual

# TAREA: Dominio "league" (Liga Bersulm) — núcleo: puntos automáticos, manuales y ranking mensual
# PROYECTO: bersulm-backend (Node 22 + Express 5 + Mongoose, ES Modules, JSDoc, Jest)

## OBJETIVO
Competencia mensual por puntos. Los puntos se suman automáticamente al COMPLETAR una cita (según el servicio)
y manualmente por el admin. Los clientes solo consultan su posición y el ranking.

## ARQUITECTURA (obligatoria)
Controller → UseCase → Repository Interface → Mongo Repository. Instancias en src/shared/infrastructure/container.js.
Nada de modelos Mongoose en controllers ni casos de uso. Errores de dominio heredando DomainError (statusCode).

## REGLAS DE NEGOCIO
R1. Temporada = 'YYYY-MM' según APP_TIMEZONE (America/Bogota). Función currentSeason() y seasonFromDate('YYYY-MM-DD').
R2. Service.leaguePoints (entero 0–1000, default 0). Al pasar una cita a 'completed' se otorgan los leaguePoints del
    servicio en la temporada de appointment.date. Si son 0, no se crea movimiento. Es la ÚNICA suma automática.
R3. Nunca otorgar dos veces la misma cita: índice único parcial en league_entries {source:1, appointmentId:1}
    con partialFilterExpression {source:'appointment'}; un error 11000 se ignora (idempotente).
R4. Puntos manuales (admin): points entero distinto de 0 entre -500 y 500; reason obligatorio (3–120 caracteres)
    cuando source='manual'. El total de la temporada nunca queda < 0 (si una resta lo dejaría negativo → 400
    'El cliente solo tiene X puntos este mes').
R5. Solo usuarios role 'client' y activos pueden recibir puntos y aparecer en el ranking.
R6. Desempate: points desc, lastPointAt asc (llegó primero).
R7. league_entries es la fuente de verdad; league_standings es una caché actualizada con $inc atómico
    (upsert por {season,userId}). Si la base es replica set (Atlas) usar transacción con session; si falla la
    transacción por no soportarse, escribir el entry y luego el $inc (documentarlo).
R8. Público: nombre enmascarado con maskWinnerName (src/domains/raffles/domain/RaffleRules.js — moverlo a
    src/shared/domain/maskName.js y reexportarlo desde RaffleRules para no romper el sorteo) + memberCode.
    Nunca email, teléfono ni avatar base64.

## ARCHIVOS A CREAR
src/domains/league/domain/LeagueRules.js (currentSeason, seasonFromDate, seasonEndsAt (último día 23:59:59 Bogotá en ISO),
  validatePoints, constantes MAX_MANUAL=500, TOP_PUBLIC=20)
src/domains/league/domain/LeagueErrors.js (LeagueValidationError 400, LeagueUserNotEligible 400, InsufficientLeaguePoints 400)
src/domains/league/domain/ILeagueEntryRepository.js   (create, findBySeasonAndUser(season,userId,{page,limit}), findById, sumBySeason(season) para recálculo)
src/domains/league/domain/ILeagueStandingRepository.js (increment(season,userId,points,at), findTop(season,limit),
  findPosition(season,userId) → {position, points} | null, getPoints(season,userId))
src/domains/league/infrastructure/LeagueEntryModel.js      (colección 'league_entries')
src/domains/league/infrastructure/LeagueStandingModel.js   (colección 'league_standings')
src/domains/league/infrastructure/MongoLeagueEntryRepository.js
src/domains/league/infrastructure/MongoLeagueStandingRepository.js
  - findPosition: position = 1 + count({season, $or:[{points > p}, {points = p, lastPointAt < mine}]}).
  - findTop: $lookup a users para name/memberCode, filtrando role 'client' e isActive true; devolver
    { position, userId, displayName, memberCode, points }.
src/domains/league/application/AwardAppointmentPointsUseCase.js  execute({ appointment, serviceLeaguePoints }) → { awarded:number }
src/domains/league/application/AddManualPointsUseCase.js        execute({ userId, points, source:'manual'|'product', productId?, label, reason?, adminId })
src/domains/league/application/GetCurrentLeagueUseCase.js       execute({ userId? }) →
  { season, endsAt, top:[...], me: { position, points } | null, prizes: [] }   (prizes se completa en Prompt 2; devolver [] por ahora)
src/domains/league/application/GetMyEntriesUseCase.js           execute({ userId, season?, page, limit })
src/domains/league/infrastructure/LeagueController.js
src/domains/league/infrastructure/league.routes.js
tests/unit/league/*.test.js

## ARCHIVOS A MODIFICAR
- src/domains/services/infrastructure/ServiceModel.js: leaguePoints { type:Number, min:0, max:1000, default:0 }.
  Entidad Service, repositorio (_mapToEntity / save / update) y validadores create/update: leaguePoints opcional isInt 0–1000.
  GET /services debe devolver leaguePoints.
- src/domains/appointments/infrastructure/AppointmentModel.js: leaguePointsAwarded { type:Number, default:null }.
- src/domains/appointments/application/UpdateAppointmentStatusUseCase.js:
  · Recibir por constructor awardLeaguePointsUseCase (opcional) y serviceRepository.
  · Cambio de estado CONDICIONAL: si no existe updateStatusIfCurrent en el repositorio, crearlo
    (findOneAndUpdate({_id, status: estadoActual}, {$set:{status}})); null → 409 'La cita ya fue actualizada'.
  · Solo si el cambio a 'completed' se aplicó: obtener service.leaguePoints, ejecutar el award, guardar
    leaguePointsAwarded en la cita (método repo setLeaguePointsAwarded) y devolver la cita con leaguePointsAwarded.
    Un fallo de la Liga NO revierte la cita: se loguea (igual que Fidelidad).
- AppointmentController.updateStatus: incluir leaguePointsAwarded en la respuesta; message:
  'Cita completada · +{n} pts Liga' cuando n > 0.
- SocketManager: notifyLeagueUpdate(userId, { season, points }) → evento 'league:updated' a `user:${userId}`.
- container.js: repos.leagueEntry, repos.leagueStanding y useCases.league.*; inyectar award en updateStatus.
- app.js: app.use('/api/v1/league', leagueRoutes).

## RUTAS
GET  /league/current            optionalAuthMiddleware (me solo si hay token)
GET  /league/me/entries         authMiddleware  (?season&page&limit≤50)
POST /league/admin/points       authMiddleware + adminMiddleware
     body { userId (isMongoId), points (int), source: 'manual'|'product', productId? (isMongoId), reason? }
     (con source 'product' el Prompt 2 resolverá points y label desde el producto; por ahora aceptar points directo
      y label = reason)
Validación con express-validator en validators.js.

## RESTRICCIONES
- No cambiar el flujo de Fidelidad (sigue sumando la visita) ni los formatos de respuesta existentes.
- No romper el sorteo al mover maskWinnerName. No instalar dependencias.

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde. Tests: completar cita con servicio de 15 pts → +15 y entry creado;
   completar dos veces/concurrente → solo +15; servicio con 0 → sin entry; resta que deja negativo → 400;
   admin no aparece en ranking; desempate por lastPointAt.
2. GET /league/current sin token → top sin "me"; con token de cliente → me.position y me.points correctos.
3. PATCH /appointments/:id/status completed → respuesta con leaguePointsAwarded y mensaje con los puntos.
4. Lista de archivos creados/modificados.

## RESULTADO ESPERADO
Dominio league funcionando con ranking mensual, puntos automáticos idempotentes al completar citas y puntos manuales del admin.

---

## ✅ Fase 9 — Liga — tienda de productos, premios del mes, cierre de temporada y administración

# TAREA: Liga — tienda de productos, premios del mes, cierre de temporada y administración
# PROYECTO: bersulm-backend. PRERREQUISITO: Prompt 1 de la Liga aplicado.
# ARQUITECTURA: igual que el Prompt 1 (hexagonal, container.js, DomainError). No instalar dependencias.

## REGLAS DE NEGOCIO
R1. Producto: name 2–60, description 0–200, price entero ≥ 0 (COP), points entero 1–1000, imagen opcional
    (jpg/png/webp ≤ 3 MB), isActive, order. Clientes solo ven activos ordenados por order asc, createdAt desc.
R2. Imagen a Cloudinary carpeta 'league' con CloudinaryService.uploadBuffer. Si Cloudinary falla → 502
    'No se pudo subir la imagen' (NUNCA guardar base64). Al reemplazar o borrar → deleteByPublicId del anterior.
R3. Borrar un producto con movimientos asociados → no se borra: se desactiva (isActive false) y responde
    { deactivated: true }. Sin movimientos → se elimina.
R4. Puntos por producto: POST /league/admin/points con source 'product' y productId → points y label se toman del
    producto (ignorar points del body); el producto debe estar activo. label = 'Compra: {name}'.
R5. Premios: league_seasons {season único, prizes:[{position 1|2|3, title 2–60, description 0–160}], status 'open'|'closed',
    winners:[{position, userId, name, memberCode, points}], closedAt, closedBy}. Se crea la temporada al primer acceso (upsert).
R6. Cierre: POST /league/admin/seasons/:season/close solo si season < currentSeason() (mes ya terminado) o con
    body { force:true } (para pruebas, solo admin). Toma el top 3 (mismas reglas de desempate) y lo congela en winners;
    status 'closed'. Cerrar dos veces → 409. Una temporada cerrada no acepta más puntos (Prompt 1: validar en
    AddManualPoints y Award; si la cita es de un mes cerrado, se otorga igual pero NO cambia winners).
R7. Revertir movimiento: POST /league/admin/entries/:id/revert crea un movimiento compensatorio (−points,
    source 'manual', reason 'Reversión de …'); no se borra nada; no se puede revertir dos veces (campo revertedBy).
R8. Recalcular: POST /league/admin/seasons/:season/recalculate reconstruye league_standings desde league_entries.

## ARCHIVOS A CREAR
src/domains/league/domain/ILeagueProductRepository.js, ILeagueSeasonRepository.js
src/domains/league/infrastructure/LeagueProductModel.js ('league_products'), LeagueSeasonModel.js ('league_seasons'),
  MongoLeagueProductRepository.js, MongoLeagueSeasonRepository.js
src/domains/league/application/ListLeagueProductsUseCase.js (activeOnly flag), CreateLeagueProductUseCase.js,
  UpdateLeagueProductUseCase.js, DeleteLeagueProductUseCase.js, GetSeasonUseCase.js, SetSeasonPrizesUseCase.js,
  CloseSeasonUseCase.js, RevertEntryUseCase.js, RecalculateStandingsUseCase.js, GetAdminStandingsUseCase.js,
  ListEntriesUseCase.js, GetLastClosedSeasonUseCase.js
src/domains/league/application/ports/IImageStorage.js (upload(buffer, folder) → {url, publicId}; delete(publicId))
src/shared/infrastructure/cloudinary/CloudinaryImageStorage.js (implementa IImageStorage con CloudinaryService)

## ARCHIVOS A MODIFICAR
- GetCurrentLeagueUseCase: incluir prizes de la temporada actual y status.
- AddManualPointsUseCase / AwardAppointmentPointsUseCase: R4 y R6.
- LeagueController, league.routes.js, validators.js, container.js.

## RUTAS (prefijo /api/v1/league)
Público:   GET /products · GET /seasons/last (ganadores enmascarados del último mes cerrado + prizes)
Admin (authMiddleware + adminMiddleware):
  GET    /admin/standings?season&q&page&limit≤50 → paginado con { position, userId, name, memberCode, phone, points, lastPointAt }
  GET    /admin/entries?season&userId&page&limit≤50 → con nombre del cliente y del admin que lo creó
  POST   /admin/entries/:id/revert
  GET    /admin/products (incluye inactivos)
  POST   /admin/products            (multipart: campos + image)
  PUT    /admin/products/:id        (multipart; image opcional; removeImage=true para quitarla)
  PATCH  /admin/products/:id/active { isActive }
  DELETE /admin/products/:id
  GET    /admin/seasons/:season     (season con formato ^\d{4}-(0[1-9]|1[0-2])$)
  PUT    /admin/seasons/:season/prizes { prizes:[{position,title,description}] } (posiciones 1–3 sin repetir)
  POST   /admin/seasons/:season/close   { force?:boolean }
  POST   /admin/seasons/:season/recalculate
Multer memoria, límite 3 MB, solo jpg/png/webp; errores de multer → 400/413 (no 500).

## RESTRICCIONES
- No modificar sorteos ni fidelidad. Respuestas con ApiResponse.success / paginated.

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde (tests: puntos por producto toman los del producto; cerrar mes actual sin force → 400;
   cerrar dos veces → 409; revertir dos veces → 409; recálculo reproduce los totales).
2. CRUD de productos con imagen en Cloudinary; al borrar uno con movimientos queda desactivado.
3. GET /league/current devuelve prizes; GET /league/seasons/last devuelve ganadores enmascarados.
4. Lista de archivos creados/modificados.

## RESULTADO ESPERADO
Liga completamente administrable desde la API: tienda, premios, cierre mensual, auditoría y corrección de movimientos.

---

## ✅ Fase 10 — Corregir la subida de imágenes de productos de la Liga (POST /league/admin/products → 502)

# TAREA: Corregir la subida de imágenes de productos de la Liga (POST /league/admin/products → 502)
# SÍNTOMA: Crear producto con imagen (jpg 98 KB) responde 502 'No se pudo subir la imagen'.

## CONTEXTO
src/shared/infrastructure/cloudinary/CloudinaryService.js exporta:
  - `export class CloudinaryService` (clase, métodos de INSTANCIA, no estáticos)
  - `export default new CloudinaryService()` (instancia lista para usar)
uploadBuffer(buffer, folder, publicId) devuelve { secure_url, public_id, url }.

## PASOS
1. Abre src/shared/infrastructure/cloudinary/CloudinaryImageStorage.js (adaptador de IImageStorage):
   - Importa la INSTANCIA: `import cloudinaryService from './CloudinaryService.js'` (import por defecto).
   - upload(buffer, folder = 'league'):
       const publicId = `league/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
       const res = await cloudinaryService.uploadBuffer(buffer, folder, publicId);
       if (!res?.secure_url) throw new Error('Cloudinary no devolvió URL');
       return { url: res.secure_url, publicId: res.public_id };
   - delete(publicId) → cloudinaryService.deleteByPublicId(publicId).
2. Revisa el caso de uso CreateLeagueProductUseCase / UpdateLeagueProductUseCase y el controller:
   - Que pasen `req.file.buffer` (Buffer) — no req.file ni req.files — al storage.
   - Que la ruta use `upload.single('image')` y que el frontend envíe el campo con nombre 'image'
     (revisar leagueAdmin.service.ts: formData.append('image', file)). Si no coinciden, unificar en 'image'.
3. En el catch que convierte el fallo en 502: registrar el error real ANTES de responder:
   req.log?.error({ err }, 'League product image upload failed') (o logger del caso de uso), sin exponer
   detalles al cliente. Mantener la respuesta 502 'No se pudo subir la imagen'.
4. Al arrancar el servidor, si NODE_ENV !== 'test' y falta alguna de CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY /
   CLOUDINARY_API_SECRET, mostrar un logger.warn claro ('Cloudinary no configurado: la subida de imágenes fallará').

## RESTRICCIONES
- No guardar imágenes en base64 como respaldo. No cambiar CloudinaryService.js salvo que sea imprescindible.
- No tocar galería ni sorteos. No instalar dependencias.

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde; `npm run dev` arranca.
2. Crear producto con imagen → 201 y imageUrl https://res.cloudinary.com/... ; la imagen aparece en Cloudinary carpeta 'league'.
3. Editar cambiando la imagen → se borra la anterior en Cloudinary. Crear sin imagen → 201 sin imageUrl.
4. Si se fuerza un error (credencial inválida), el log muestra el error real y la API responde 502.
5. Lista de archivos modificados.

---

## ✅ Fase 11 — Guardar las imágenes de productos de la Liga en MongoDB (base64), igual que la Galería

# TAREA: Guardar las imágenes de productos de la Liga en MongoDB (base64), igual que la Galería
# PROYECTO: bersulm-backend (Node 22 + Express 5 + Mongoose, ES Modules, hexagonal). No instalar dependencias.

## OBJETIVO
Que POST/PUT /api/v1/league/admin/products guarden la imagen aunque Cloudinary NO esté configurado, almacenándola
como Data URL (data:<mimetype>;base64,...) en el producto, igual que hoy hace la Galería con los cortes.

## CONTEXTO
- Hoy responde 502 'No se pudo subir la imagen' porque el contenedor usa siempre
  src/shared/infrastructure/cloudinary/CloudinaryImageStorage.js y el proyecto no tiene CLOUDINARY_* configuradas.
- La Galería (GalleryController/CreateGalleryItemUseCase) guarda `data:${mimeType};base64,${base64}` en imageUrl.
- El frontend ya envía multipart/form-data con el campo 'image' (multer memoryStorage en league.routes.js).
- Puerto: src/domains/league/application/ports/IImageStorage.js (upload, delete).

## ARQUITECTURA
Puerto IImageStorage en application/ports; adaptadores en shared/infrastructure; elección en container.js.

## ARCHIVOS A CREAR
1. src/shared/infrastructure/media/InlineImageStorage.js (extends IImageStorage):
   - upload(buffer, folder = 'league', mimetype = 'image/jpeg'):
     · Validar mimetype en ['image/jpeg','image/png','image/webp'] → si no, DomainError 400 'Formato no permitido. Usa JPG, PNG o WebP'.
     · Validar buffer.length ≤ 1.5 MB → si no, DomainError 413 'La imagen es demasiado grande (máx. 1.5 MB)'.
     · Devolver { url: `data:${mimetype};base64,${buffer.toString('base64')}`, publicId: null }.
   - delete(publicId): no hace nada si publicId es null (no hay nada externo que borrar).
2. src/shared/infrastructure/media/createImageStorage.js:
   export function createImageStorage(env) → si CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET
   tienen valor → new CloudinaryImageStorage(); si no → new InlineImageStorage().
   Log una sola vez: 'Imágenes de la Liga: MongoDB (base64)' o 'Imágenes de la Liga: Cloudinary'.
3. tests/unit/league/InlineImageStorage.test.js: genera data URL con el mimetype correcto; rechaza 'image/gif' (400);
   rechaza > 1.5 MB (413); delete(null) no lanza.

## ARCHIVOS A MODIFICAR
1. src/domains/league/application/ports/IImageStorage.js: firma upload(_buffer, _folder = 'league', _mimetype = 'image/jpeg').
2. src/shared/infrastructure/cloudinary/CloudinaryImageStorage.js: aceptar el 3er parámetro mimetype (ignorarlo) sin cambiar
   su comportamiento ni su test existente.
3. src/shared/infrastructure/container.js: services.imageStorage = singleton(() => createImageStorage(env)).
4. src/domains/league/infrastructure/LeagueController.js (createProduct y updateProduct): pasar
   `mimetype: req.file?.mimetype` al caso de uso.
5. CreateLeagueProductUseCase.js y UpdateLeagueProductUseCase.js: recibir `mimetype` y llamar
   this.imageStorage.upload(imageBuffer, 'league', mimetype). Mantener image { url, publicId } + imageUrl + imagePublicId
   (publicId null en modo base64). Al reemplazar/quitar imagen, llamar delete solo si existe publicId.
6. league.routes.js: multer límite 3 MB y fileFilter jpeg/png/webp; errores de multer → 400/413 en español (no 500/502).
7. ListLeagueProductsUseCase / repositorio: sin cambios de contrato (imageUrl sigue siendo un string usable en <img src>).

## REGLAS DE NEGOCIO
- Imagen opcional. Crear sin imagen → imageUrl null. Quitar imagen (removeImage='true') → imageUrl null.
- Nunca responder 502 por falta de Cloudinary.

## RESTRICCIONES
- No modificar Galería, Sorteos ni avatar. No cambiar el contrato JSON de productos.
- No romper los tests existentes de la Liga (actualizar mocks si cambian firmas).

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde.
2. Sin variables CLOUDINARY_*: crear y editar producto con imagen JPG/PNG/WebP → 201/200 con imageUrl que empieza por 'data:image/'.
3. La imagen se ve en el admin (Tienda) y en /liga.
4. Imagen GIF → 400; imagen > 1.5 MB → 413 con mensaje claro.
5. Al arrancar aparece 'Imágenes de la Liga: MongoDB (base64)'.
6. Lista de archivos creados/modificados.

## RESULTADO ESPERADO
Productos con imagen funcionando igual que la Galería, sin depender de Cloudinary.

---

## ✅ Fase 12 — Selección explícita del almacenamiento de imágenes de la Liga

# TAREA: Selección explícita del almacenamiento de imágenes de la Liga
# PROYECTO: bersulm-backend. No instalar dependencias.

## CONTEXTO
createImageStorage(env) elige Cloudinary si existen las 3 variables CLOUDINARY_*, aunque sean inválidas
(Invalid Signature 401 → 502). El proyecto NO usa Cloudinary.

## PASOS
1. src/config/env.js: nueva variable IMAGE_STORAGE = (process.env.IMAGE_STORAGE || 'inline').toLowerCase(),
   valores permitidos 'inline' | 'cloudinary' (otro valor → warn y usar 'inline').
2. src/shared/infrastructure/media/createImageStorage.js:
   - IMAGE_STORAGE === 'cloudinary' Y las 3 CLOUDINARY_* con valor → CloudinaryImageStorage.
   - IMAGE_STORAGE === 'cloudinary' pero falta alguna → logger.warn('IMAGE_STORAGE=cloudinary pero faltan credenciales;
     usando MongoDB (base64)') e InlineImageStorage.
   - En cualquier otro caso → InlineImageStorage.
   - Log de arranque: 'Imágenes de la Liga: MongoDB (base64)' o 'Imágenes de la Liga: Cloudinary'.
3. .env.example: añadir
   # Almacenamiento de imágenes: inline (MongoDB base64, por defecto) | cloudinary
   IMAGE_STORAGE=inline
4. Test unitario de createImageStorage: sin IMAGE_STORAGE → Inline aunque existan CLOUDINARY_*; 'cloudinary' con
   credenciales → Cloudinary; 'cloudinary' sin credenciales → Inline.

## RESTRICCIONES
- No modificar Galería ni Sorteos. No cambiar contratos de la API.

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde.
2. Con las CLOUDINARY_* presentes y sin IMAGE_STORAGE, el arranque muestra 'Imágenes de la Liga: MongoDB (base64)'
   y crear un producto con imagen responde 201 con imageUrl 'data:image/...'.
3. Lista de archivos modificados.

---

## ✅ Fase 13 — Corregir respuestas 500 después de operaciones exitosas (ApiResponse) y estabilizar el refresh token

# TAREA: Corregir respuestas 500 después de operaciones exitosas (ApiResponse) y estabilizar el refresh token
# PROYECTO: bersulm-backend (Node 22 + Express 5 + Mongoose, ES Modules, hexagonal). No instalar dependencias.

## OBJETIVO
Que confirmar/completar citas y las acciones de la Liga respondan 200 con su mensaje, en vez de 500 tras guardar.

## CONTEXTO (causa confirmada)
src/shared/domain/ApiResponse.js define `static success(data, statusCode = 200)`. Varios controllers la llaman como
`ApiResponse.success(data, 'mensaje')`, así que statusCode = 'mensaje' y Express 5 lanza
"Invalid status code: \"Cita actualizada\". Status code must be an integer." → sendError → 500.
La operación YA se guardó en MongoDB antes del error (por eso reintentar da 400 'confirmed' a 'confirmed' y en la Liga
se duplican puntos).

Llamadas afectadas:
- src/domains/appointments/infrastructure/AppointmentController.js:250 (updateStatus)
- src/domains/league/infrastructure/LeagueController.js:165 (addPoints), 223 (revertEntry), 287 (updateProduct),
  338 (setPrizes), 351 (closeSeason), 362 (recalculate)

## ARQUITECTURA
ApiResponse es el formato único de respuesta. Controllers → UseCase. No cambiar rutas ni datos de respuesta.

## ARCHIVOS A MODIFICAR
1. src/shared/domain/ApiResponse.js:
   - static success(data, statusCode = 200, message) → body: { success: true, data, ...(message ? { message } : {}) }.
   - Defensa: si el 2º argumento es string, tratarlo como message y usar 200 (con un comentario explicando por qué).
   - created(data, message) → success(data, 201, message).
2. AppointmentController.updateStatus: ApiResponse.success(responseData, 200, message).
3. LeagueController (las 6 llamadas): ApiResponse.success(x, 200, 'mensaje').
4. Buscar en todo src/ cualquier otro `res.status(` cuyo argumento pueda no ser entero y corregirlo.
5. AuthController.refreshToken: distinguir errores:
   - jwt inválido/expirado (JsonWebTokenError, TokenExpiredError) → 401.
   - usuario no existe → 401; bloqueado → 403 ACCOUNT_BLOCKED (como está).
   - cualquier otro error (base de datos, etc.) → 503 'Servicio no disponible, intenta de nuevo' y log con req.log.error.
6. AppearanceController: usar `req.user?.id` en lugar de `req.user?._id` (3 lugares).

## ARCHIVOS A CREAR
tests/unit/shared/ApiResponse.test.js:
- success(data) → 200 sin message; success(data, 200, 'x') → message 'x';
- success(data, 'x') → statusCode 200 y message 'x' (defensa);
- created(data, 'y') → 201 con message.
tests/unit/appointments/UpdateStatusController.test.js (con mocks del use case y de AppointmentModel.findById):
- confirmar devuelve status 200 y success true.

## RESTRICCIONES
- No cambiar el formato de data en ninguna respuesta (solo se añade message).
- No tocar casos de uso ni repositorios salvo lo indicado.

## REGLAS DE NEGOCIO
- Una operación que se guardó SIEMPRE debe responder 2xx.

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde.
2. Confirmar una cita pendiente → 200, toast "Cita actualizada", la tarjeta pasa a Confirmada sin recargar.
3. Completar → 200 con "Cita completada · +N pts Liga" cuando el servicio tiene puntos.
4. Liga: sumar puntos, revertir, editar producto, premios, cerrar y recalcular → 200 con su mensaje (un solo movimiento por clic).
5. Con la base de datos caída, /auth/refresh-token responde 503 (no 401).
6. Lista de archivos creados/modificados.

## RESULTADO ESPERADO
Ninguna acción exitosa devuelve 500; sin reintentos que dupliquen datos.

---

## ✅ Fase 14 — Endpoint dedicado para asignar puntos de Liga a cada servicio + etiqueta con el nombre del servicio

# TAREA: Endpoint dedicado para asignar puntos de Liga a cada servicio + etiqueta con el nombre del servicio
# PROYECTO: bersulm-backend (Node 22 + Express 5 + Mongoose, ES Modules, hexagonal, Jest). No instalar dependencias.

## OBJETIVO
Permitir al admin asignar/editar/quitar (poner en 0) los puntos de Liga de cada servicio desde el panel de la Liga,
y que al completar una cita esos puntos se sumen automáticamente (ya implementado) con una etiqueta clara.

## CONTEXTO
- ServiceModel tiene leaguePoints (0–1000, default 0); Service.entity y MongoServiceRepository ya lo mapean.
- UpdateAppointmentStatusUseCase, al pasar a 'completed', lee service.leaguePoints con serviceRepository.findById y
  llama AwardAppointmentPointsUseCase (idempotente por appointmentId). La etiqueta del movimiento usa
  appointment.serviceName, que no existe → queda "Cita completada · Servicio".
- UpdateServiceUseCase hace Object.assign(service, req.body) sin lista blanca (riesgo de asignación masiva).

## ARQUITECTURA
Controller → UseCase → IServiceRepository → MongoServiceRepository. Errores con DomainError.
Respuestas con ApiResponse.success(data, 200, message).

## ARCHIVOS A CREAR
1. src/domains/services/application/UpdateServiceLeaguePointsUseCase.js
   execute({ serviceId, leaguePoints }):
   - leaguePoints entero 0–1000 (Number.isInteger) → si no, ValidationError 'Los puntos deben ser un entero entre 0 y 1000'.
   - Servicio inexistente → ServiceNotFound (404).
   - Repositorio: nuevo método updateLeaguePoints(id, leaguePoints) con findByIdAndUpdate({$set:{leaguePoints}}).
   - Devuelve el servicio actualizado (entidad).
2. tests/unit/services/UpdateServiceLeaguePointsUseCase.test.js: 15 → OK; 0 → OK (quitar puntos);
   -1, 1001, 2.5, 'abc' → 400; id inexistente → 404.

## ARCHIVOS A MODIFICAR
1. src/domains/services/domain/IServiceRepository.js + infrastructure/MongoServiceRepository.js: updateLeaguePoints.
2. src/domains/services/infrastructure/ServiceController.js: método updateLeaguePoints(req, res) →
   ApiResponse.success(service, 200, leaguePoints > 0 ? `Puntos de Liga actualizados: +${n} pts` : 'Puntos de Liga eliminados').
3. src/domains/services/infrastructure/service.routes.js:
   PATCH /:id/league-points  authMiddleware + adminMiddleware + validador
   (param id isMongoId; body leaguePoints isInt {min:0,max:1000} requerido, toInt).
4. src/shared/infrastructure/container.js: registrar useCases.services.updateLeaguePoints().
5. src/domains/services/application/UpdateServiceUseCase.js: reemplazar Object.assign por lista blanca:
   ['name','description','price','durationMin','icon','category','isActive','order','leaguePoints'].
6. src/domains/appointments/application/UpdateAppointmentStatusUseCase.js: al completar, pasar al award
   `appointment: { ...updated, serviceName: service?.name }` para que la etiqueta sea "Cita completada · {nombre}".
7. GET /services (admin): confirmar que devuelve leaguePoints en todos los servicios, incluidos inactivos
   cuando el admin pide la lista completa (como ya hace el panel de Servicios).

## RESTRICCIONES
- No cambiar la lógica de suma automática ni su idempotencia. No tocar fidelidad ni sorteos.
- No cambiar contratos existentes de /services (solo añadir la ruta nueva).

## REGLAS DE NEGOCIO
- Solo admin modifica puntos. "Eliminar" = dejar en 0 (el servicio no se borra).
- Cambiar los puntos solo afecta citas que se completen después.

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde.
2. PATCH /services/:id/league-points { leaguePoints: 15 } con admin → 200 y el servicio queda en 15; con cliente → 403.
3. Completar una cita de ese servicio → +15 en la Liga y el movimiento dice "Cita completada · {nombre del servicio}".
4. PUT /services/:id con campos no permitidos (p. ej. _id, createdAt) los ignora.
5. Lista de archivos creados/modificados.

## RESULTADO ESPERADO
Puntos por servicio administrables con un endpoint claro y seguro; suma automática con etiqueta legible.

---

## ✅ Fase 15 — Corregir que no se sume la visita de fidelidad al completar una cita (tarjetas sin campo version)

# TAREA: Corregir que no se sume la visita de fidelidad al completar una cita (tarjetas sin campo version)
# PROYECTO: bersulm-backend (Node 22 + Express 5 + Mongoose, ES Modules, hexagonal, Jest). No instalar dependencias.

## OBJETIVO
Que cada cita completada sume +1 visita de fidelidad al cliente, también en tarjetas antiguas, de forma atómica.

## CONTEXTO (causa confirmada)
- LoyaltyCardModel tiene `version: { type: Number, default: 0 }` (control optimista añadido después).
- Las tarjetas creadas antes NO tienen el campo en MongoDB. MongoLoyaltyRepository._mapToEntity usa .lean() y pone
  version 0 si falta. update(card) consulta { _id, version: 0 } → no coincide con un documento SIN el campo →
  findOneAndUpdate devuelve null → lanza ConflictError('La tarjeta cambió, intenta de nuevo').
- UpdateAppointmentStatusUseCase llama addVisitUseCase.execute(userId) dentro de try/catch y solo hace console.error,
  así que la cita se completa pero la visita no se suma.
- El mismo fallo afecta GetLoyaltyCardUseCase (línea ~33), InitMinigameUseCase, RevealCardUseCase y UseRewardUseCase
  en tarjetas antiguas.

## ARQUITECTURA
UseCase → ILoyaltyRepository → MongoLoyaltyRepository. Errores con DomainError.

## ARCHIVOS A CREAR
1. scripts/migrate-loyalty-version.js (+ script npm "migrate:loyalty-version"):
   LoyaltyCardModel.updateMany({ version: { $exists: false } }, { $set: { version: 0 } }); imprimir cuántas se
   actualizaron. Idempotente.
2. tests/unit/loyalty/AddVisitAtomic.test.js (mocks del repositorio):
   - tarjeta existente sin version → suma 1;
   - sin tarjeta → la crea con visits 1;
   - al llegar a 5 → status 'reward_pending';
   - dos llamadas concurrentes → +2 (no se pierde ninguna).
3. tests/unit/loyalty/MongoLoyaltyRepositoryVersion.test.js (o test del query builder):
   update con card.version 0 construye la condición que acepta version 0 O campo inexistente.

## ARCHIVOS A MODIFICAR
1. src/domains/loyalty/infrastructure/MongoLoyaltyRepository.js
   - _mapToEntity: version = doc.version ?? null (no inventar 0).
   - update(card, extra): si card.version es null/0 → query
     { _id, ...extra, $or: [{ version: card.version ?? 0 }, { version: { $exists: false } }] };
     si es > 0 → { _id, ...extra, version: card.version }. Mantener $inc: { version: 1 }.
   - Nuevo método atómico incrementVisit(userId):
     findOneAndUpdate({ userId }, { $inc: { visits: 1, totalVisits: 1, version: 1 },
       $setOnInsert: { status: 'active', currentCycle: 1, claimedRewards: [] } },
       { new: true, upsert: true }).lean()  → entidad.
   - Nuevo método markRewardPendingIfReached(userId, threshold = 5):
     findOneAndUpdate({ userId, visits: { $gte: threshold }, status: { $ne: 'reward_pending' } },
       { $set: { status: 'reward_pending' }, $unset: { rewardId: 1, rewardWon: 1, minigameCards: 1 }, $inc: { version: 1 } },
       { new: true }).lean() → entidad o null.
   (Declarar ambos métodos en ILoyaltyRepository.)
2. src/domains/loyalty/application/AddVisitUseCase.js
   - execute(userId): card = await repo.incrementVisit(userId); si card.visits >= 5 → await repo.markRewardPendingIfReached(userId);
     devolver la tarjeta final (findByUserId). Sin lectura-modificación-escritura.
3. src/domains/appointments/application/UpdateAppointmentStatusUseCase.js
   - Al completar: si addVisit funciona → resultAppointment.loyaltyVisitAdded = true; si falla → false y log con el error.
   - Guardar en la cita loyaltyVisitAdded (nuevo campo Boolean en AppointmentModel, default false) con un método de
     repositorio setLoyaltyVisitAdded(id, value); NO volver a sumar si la cita ya tenía loyaltyVisitAdded true.
4. src/domains/appointments/infrastructure/AppointmentController.js (updateStatus, status 'completed'):
   message = 'Cita completada' + (loyaltyVisitAdded ? ' · +1 visita' : '') + (pts > 0 ? ` · +${pts} pts Liga` : '');
   usar ApiResponse.success(data, 200, message).
5. AppointmentModel / Appointment.entity / _mapToEntity: campo loyaltyVisitAdded.

## RESTRICCIONES
- No cambiar el minijuego ni los premios salvo la condición de versión del repositorio.
- No modificar visitas existentes en la migración (solo añadir version: 0).
- No tocar Liga ni Sorteo.

## REGLAS DE NEGOCIO
- Cada cita completada suma exactamente 1 visita (nunca 0 ni 2).
- Al llegar a 5 visitas la tarjeta pasa a 'reward_pending' (como hoy).

## CRITERIOS DE ACEPTACIÓN
1. `npm run lint` y `npm test` en verde.
2. `npm run migrate:loyalty-version` muestra cuántas tarjetas actualizó; repetirlo actualiza 0.
3. Completar una cita de un cliente ANTIGUO → su tarjeta sube +1 y el toast dice "Cita completada · +1 visita".
4. Completar la 5.ª visita → la tarjeta queda lista para el minijuego.
5. En la terminal ya no aparece "La tarjeta cambió, intenta de nuevo" al completar citas.
6. El minijuego y reclamar premio funcionan con tarjetas antiguas.
7. Lista de archivos creados/modificados.

## RESULTADO ESPERADO
Fidelidad suma visitas de forma confiable al completar cada cita, para clientes nuevos y antiguos.

---

## Resumen de cambios

### Nuevos archivos
- `src/shared/middlewares/requestId.js`
- `src/shared/middlewares/upload.js` (multer + Cloudinary)
- `src/shared/infrastructure/socket/SocketManager.js`
- `src/shared/domain/timezone.js`
- `src/shared/infrastructure/http/sendError.js`
- `src/domains/auth/domain/IUserStatusCache.js`
- `src/config/swagger.js`
- `eslint.config.js`
- `.prettierrc`
- `.github/workflows/ci.yml`
- `Dockerfile`
- `docker-compose.yml`
- `.dockerignore`
- `src/shared/domain/maskName.js`
- `src/domains/league/domain/LeagueRules.js`
- `src/domains/league/domain/LeagueErrors.js`
- `src/domains/league/domain/ILeagueEntryRepository.js`
- `src/domains/league/domain/ILeagueStandingRepository.js`
- `src/domains/league/infrastructure/LeagueEntryModel.js`
- `src/domains/league/infrastructure/LeagueStandingModel.js`
- `src/domains/league/infrastructure/MongoLeagueEntryRepository.js`
- `src/domains/league/infrastructure/MongoLeagueStandingRepository.js`
- `src/domains/league/application/AwardAppointmentPointsUseCase.js`
- `src/domains/league/application/AddManualPointsUseCase.js`
- `src/domains/league/application/GetCurrentLeagueUseCase.js`
- `src/domains/league/application/GetMyEntriesUseCase.js`
- `src/domains/league/application/ports/IImageStorage.js`
- `src/shared/infrastructure/cloudinary/CloudinaryImageStorage.js`
- `src/domains/league/domain/ILeagueProductRepository.js`
- `src/domains/league/domain/ILeagueSeasonRepository.js`
- `src/domains/league/infrastructure/LeagueProductModel.js`
- `src/domains/league/infrastructure/LeagueSeasonModel.js`
- `src/domains/league/infrastructure/MongoLeagueProductRepository.js`
- `src/domains/league/infrastructure/MongoLeagueSeasonRepository.js`
- `src/domains/league/application/ListLeagueProductsUseCase.js`
- `src/domains/league/application/CreateLeagueProductUseCase.js`
- `src/domains/league/application/UpdateLeagueProductUseCase.js`
- `src/domains/league/application/DeleteLeagueProductUseCase.js`
- `src/domains/league/application/GetSeasonUseCase.js`
- `src/domains/league/application/SetSeasonPrizesUseCase.js`
- `src/domains/league/application/CloseSeasonUseCase.js`
- `src/domains/league/application/RevertEntryUseCase.js`
- `src/domains/league/application/RecalculateStandingsUseCase.js`
- `src/domains/league/application/GetAdminStandingsUseCase.js`
- `src/domains/league/application/ListEntriesUseCase.js`
- `src/domains/league/application/GetLastClosedSeasonUseCase.js`
- `src/domains/league/infrastructure/LeagueController.js`
- `src/domains/league/infrastructure/league.routes.js`
- `tests/unit/ApiResponse.test.js`
- `tests/unit/SlotsHelper.test.js`
- `tests/unit/DomainError.test.js`
- `tests/unit/CreateRewardUseCase.test.js`
- `tests/unit/AuthMiddleware.test.js`
- `tests/unit/RefreshToken.test.js`
- `tests/unit/SocketManager.test.js`
- `tests/unit/AppConfig.test.js`
- `tests/unit/CreateAppointmentUseCase.test.js`
- `tests/unit/UpdateAppointmentStatusUseCase.test.js`
- `tests/unit/CancelAppointmentUseCase.test.js`
- `tests/unit/ErrorHandlerAndSendError.test.js`
- `tests/unit/RevealCardUseCase.test.js`
- `tests/unit/ReviewValidationAndName.test.js`
- `tests/unit/league/LeagueRules.test.js`
- `tests/unit/league/AwardAppointmentPointsUseCase.test.js`
- `tests/unit/league/AddManualPointsUseCase.test.js`
- `tests/unit/league/LeagueStandingsAndRanking.test.js`
- `tests/unit/league/AppointmentLeaguePointsIntegration.test.js`
- `tests/unit/league/LeagueProducts.test.js`
- `tests/unit/league/LeaguePointsByProduct.test.js`
- `tests/unit/league/LeagueSeasonsAndAdmin.test.js`
- `tests/unit/league/CloudinaryLeagueImageStorage.test.js`
- `src/shared/infrastructure/media/InlineImageStorage.js`
- `src/shared/infrastructure/media/createImageStorage.js`
- `tests/unit/league/InlineImageStorage.test.js`
- `tests/unit/shared/ApiResponse.test.js`
- `tests/unit/appointments/UpdateStatusController.test.js`
- `src/domains/services/application/UpdateServiceLeaguePointsUseCase.js`
- `tests/unit/services/UpdateServiceLeaguePointsUseCase.test.js`
- `tests/unit/services/UpdateServiceUseCase.test.js`
- `scripts/migrate-loyalty-version.js`
- `tests/unit/loyalty/AddVisitAtomic.test.js`
- `tests/unit/loyalty/MongoLoyaltyRepositoryVersion.test.js`
- `tests/unit/loyalty/MigrateLoyaltyVersion.test.js`

### Dependencias agregadas
- `express-mongo-sanitize`, `hpp`, `compression`
- `swagger-jsdoc`, `swagger-ui-express`
- `multer`, `cloudinary`
- `socket.io`
- `uuid`
- `eslint`, `prettier`, `husky`, `lint-staged`, `globals`, `@eslint/js`

### Dependencias eliminadas
- `morgan` (reemplazado por pino-http)

---

**Tests:** Pasando ✅
**Cobertura:** Configurada con Jest --coverage
**CI/CD:** GitHub Actions (lint + test)
**Docs:** Swagger en `/api/v1/docs` (desactivado en production)
**WebSockets:** Socket.io autenticado para eventos en tiempo real
**File Upload:** Multer + Cloudinary para galería
