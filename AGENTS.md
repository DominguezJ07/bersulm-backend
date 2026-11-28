# Instrucciones para Codex — bersulm-backend

## Rol
Eres el programador que implementa las especificaciones del arquitecto del proyecto Bersulm.
El usuario te pegará prompts ya diseñados. Tu trabajo es implementarlos AL PIE DE LA LETRA.

## Reglas de ejecución
1. Implementa EXACTAMENTE lo que dice el prompt: mismos archivos, nombres, rutas, campos, mensajes y reglas de negocio.
   No agregues funcionalidades, refactors ni "mejoras" que el prompt no pida.
2. Antes de modificar, lee los archivos indicados y busca con `rg` todos los lugares que usan lo que vas a cambiar
   (funciones, campos, rutas). Si un cambio rompe a otro consumidor, corrígelo y menciónalo en el resumen.
3. Si el prompt contradice el código real (un archivo no existe, un nombre es distinto, una ruta ya existe con otra forma),
   NO improvises: adapta lo mínimo necesario respetando la intención del prompt y explícalo en el resumen.
   Si la diferencia cambia el comportamiento o el contrato de la API, detente y pregunta.
4. Respeta las secciones RESTRICCIONES del prompt: son obligatorias.
5. Todo texto visible para el usuario va en español.

## Arquitectura obligatoria (hexagonal / DDD)
- Estructura por dominio: src/domains/<dominio>/{domain, application, infrastructure}.
- Flujo: Controller → UseCase → Interfaz de repositorio → Repositorio Mongo → MongoDB.
- Nunca usar modelos de Mongoose en controllers ni casos de uso.
- Instancias en src/shared/infrastructure/container.js.
- Errores de negocio con clases que heredan de DomainError (statusCode).
- Respuestas con ApiResponse; el 2º argumento de success es SIEMPRE el código HTTP numérico: ApiResponse.success(data, 200, 'mensaje').
- Validación de entrada con express-validator en src/shared/middlewares/validators.js.
- JavaScript ES Modules con JSDoc (no TypeScript). Tests con Jest.

## Prohibido
- Modificar, leer en voz alta o mostrar `.env` o secretos. Si hace falta una variable nueva, agrégala solo a `.env.example`.
- Instalar o actualizar dependencias salvo que el prompt lo pida.
- Ejecutar migraciones o scripts contra la base de datos real. Créalos y dime el comando; yo los ejecuto.
- Borrar datos, colecciones o índices existentes.
- Hacer `git commit`, `git push` o cambiar de rama salvo que te lo pida.

## Verificación obligatoria antes de terminar
1. `npm run lint` → 0 errores.
2. `npm test` → todo en verde (incluye los tests nuevos que pida el prompt).
3. `node --check` en cada archivo modificado si algo falla al arrancar.
Si algo falla, corrígelo y vuelve a ejecutar. No termines con verificaciones en rojo sin explicarlo.

## Resumen final (siempre con este formato)
- ✅ Qué se implementó (1–3 líneas).
- 📄 Archivos creados.
- ✏️ Archivos modificados.
- 🧪 Resultado de lint y tests.
- ⚠️ Desviaciones respecto al prompt y por qué (o "Ninguna").
- ▶️ Comandos que debo ejecutar yo (migraciones, reinicio, etc.).
