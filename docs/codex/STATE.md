# Estado operativo de Wallet App

Estado actualizado: 2026-12-13. Describe archivos y Git locales; no certifica el estado de producción.

## Estado funcional

- Backend implementado: autenticación API/Sanctum y web/sesiones; bolsillos con desactivación lógica; movimientos de creación/consulta sin edición/eliminación; balances; transferencias internas; reportes por período; pagos recurrentes con procesamiento programado.
- Web implementada en `backend/src/resources/js`: login, registro, Dashboard, bolsillos, movimientos, transferencias, reportes y pagos recurrentes. Reutiliza navegación, componentes, servicios HTTP y autenticación existentes.
- El Dashboard consume `/api/balances` y presenta el saldo de la cartera seleccionada, calculado por Laravel, y hasta cuatro de sus bolsillos. Las cuatro pantallas financieras adicionales consumen la API Laravel sin duplicar cálculos ni reglas financieras en React.
- `web/` y `mobile/` contienen solo `.gitkeep`; no hay aplicación React Native/Expo implementada.

## Stack comprobado

- `composer.json`: PHP `^8.3`, Laravel `^13.17`, Sanctum `^4.0`; `composer.lock`: Laravel **13.26.1**, Sanctum **4.3.3**. Imagen PHP **8.4.27-fpm-bookworm**, con BCMath y PDO PostgreSQL.
- `package-lock.json`: React/React DOM **19.2.8**, TypeScript **7.0.2**, Vite **8.3.5**, Tailwind **4.3.3**, React Router DOM **7.18.7**, Radix Alert Dialog **1.2.1**. `tsconfig.json` tiene `strict: true`.
- Dockerfiles/Compose: Node **26.12.1**, npm **12.0.2**, PostgreSQL **18.4-alpine3.24**, Nginx **1.30.6-alpine3.24**. Host observado: Node **26.13.0**, npm **11.20.0**, Compose **5.6.1**; la diferencia de Node/npm host-contenedor no requiere alineación.

## Arquitectura relevante

- Laravel y SPA comparten `backend/src`; Blade carga React/Vite y el fallback web excluye `/api`. Router, `services`, `types`, `contexts`, `providers` y `hooks` existentes evitan duplicación.
- `bootstrap/app.php` activa API stateful de Sanctum. La web usa sesión/cookies/CSRF; Bearer queda para API/móvil. `services/http.ts` incluye cookies y cabecera XSRF.
- `BalanceService` agrega movimientos con NUMERIC en PostgreSQL. Servicios de transferencias, reportes y recurrentes usan precisión decimal; transferencias y procesamiento recurrente usan transacciones/bloqueos. Los recurrentes tienen protección de unicidad por ocurrencia.
- Compose define `database`, `api`, `scheduler`, `nginx`, `pgadmin`, `frontend` (perfil development) y `frontend-build` (perfil production). El scheduler ejecuta `schedule:work`; el comando recurrente está programado cada hora sin solapamiento.
- El entrypoint PHP sincroniza dependencias con `composer.lock`, sin ejecutar migraciones. `composer setup` y scripts de creación del esqueleto sí contienen migraciones: no usarlos como arranque ni procedimiento de producción.

## Última funcionalidad terminada

Carteras lógicas por usuario: cada usuario nuevo recibe “Cartera Principal”; la migración crea esa cartera para los existentes y asigna sus bolsillos sin alterar movimientos. `pockets.wallet_id` es obligatorio y su clave foránea compuesta exige el mismo propietario. La API lista/crea carteras, acepta cartera al crear bolsillos y devuelve saldos por cartera calculados en Laravel. La web agrupa bolsillos por cartera y permite crear otra. La migración se aplicó solo a la base local `wallet_app`; producción requiere migración manual al desplegar.

- El Resumen web permite elegir una cartera y presenta únicamente su saldo calculado por Laravel y sus primeros cuatro bolsillos. En Bolsillos, cada cartera se expande o contrae con animación y muestra tres bolsillos por página, con controles independientes. La animación respeta movimiento reducido.

## Estado Git

- Ramas permanentes `dev`, `qa`, `main`, cada una con upstream `origin` correspondiente. La promoción sigue el flujo feature → dev → qa → main.
- La rama temporal `feature/financial-web-modules`, integrada en `main`, se eliminó localmente y en `origin` por solicitud expresa. La jerarquía de carteras se desarrolló en `feature/wallet-pocket-hierarchy` desde `dev`.

## Pendientes conocidos y discrepancias

- README raíz desactualizado: declara planificación/inicialización y presenta React Native/Expo como aplicación; el backend y la web ya tienen funcionalidad y `mobile/` sigue vacío. README de Laravel es el del esqueleto, no documentación funcional de Wallet App. No se modificaron por quedar fuera del bootstrap.
- Las cuatro pantallas financieras utilizan las rutas API existentes. El listado de movimientos aún devuelve todos los registros sin paginación; evaluar filtros/paginación al aumentar el volumen de datos.

## Validaciones recientes

- Nueva jerarquía: 87 pruebas Laravel y 370 aserciones correctas en `wallet_app_testing`, incluida prueba de backfill de bolsillos existentes. TypeScript, build Vite, `npm audit` (0 vulnerabilidades) y `git diff --check` correctos. Playwright comprobó agrupación de “Cartera Principal” con dos bolsillos en escritorio/móvil usando respuestas simuladas, formulario y ausencia de desbordamiento horizontal. Docker Compose operativo.
- Refinamiento frontend de la jerarquía: TypeScript y build correctos; Playwright con dos carteras y siete bolsillos simulados comprobó filtro de saldo/lista, apertura/cierre, páginas 1 y 2, teclado, móvil de 390 px y movimiento reducido. Se reinició solo `frontend` para refrescar CSS de Vite.

- Inspeccionados rutas, servicios, React, manifests/lockfiles, Docker, Git y pruebas. Existen pruebas Feature para autenticación API/web, registro web, bolsillos, movimientos, balances, transferencias, reportes y recurrentes/procesamiento/comando; no hay runner de tests frontend configurado en `package.json`.
- PHPUnit fuerza PostgreSQL `wallet_app_testing` antes de iniciar Laravel; `TestCase` comprueba entorno/base y rechaza configuración cacheada. Las 25 pruebas pertinentes de autenticación/registro web, bolsillos y balances pasaron con 96 aserciones.
- Login, Registro, Dashboard y Bolsillos se revisaron con Playwright en 1920×1080, 1366×768, 768×1024, 390×844 y 320×720, sin desbordamiento horizontal. También se comprobaron formulario, modal desktop/móvil, restauración de foco con Escape/Cancelar, skeletons desktop/móvil, error inicial/reintento y movimiento reducido.
- Validaciones frontend: `npx tsc --noEmit`, `npm run build`, `npm audit` (0 vulnerabilidades) y `git diff --check`, todas correctas. React Router y `ws` recibieron parches compatibles; Vite mantiene el aviso informativo de `fontaine` opcional.
- Docker Compose está operativo con `api`, `database` (healthy), `frontend`, `nginx`, `pgadmin` y `scheduler`; solo se reinició `frontend` para refrescar Vite. No se tocaron datos ni volúmenes.
- `npx skills list --agent codex` reconoce las tres skills locales vigentes: `ui-ux-pro-max`, `refactoring-ui` y `ux-heuristics`. UI UX Pro Max incluye su buscador local y datos; Python **3.15.2** está disponible.

## Decisiones vigentes

- Reglas permanentes en `AGENTS.md`; contexto de producto confirmado por la solicitud y código en `PRODUCT.md`. Actualizar este estado únicamente tras cambios materiales.
- Dirección visual aprobada para Dashboard/Resumen: base clara mineral, grafito/carbón, violeta profundo como único acento de interacción y verde/rojo reservados para semántica financiera. Estructura bento asimétrica, densidad contenida y bordes/sombras nítidos sin neumorfismo ni 3D.
- Skills locales en `.agents/skills`: **ui-ux-pro-max 2.15.0**, **refactoring-ui 1.5.1** y **ux-heuristics 1.6.0**. UI UX Pro Max es la única autoridad principal de UI/UX; las otras dos se usan solo por solicitud explícita.
- Impeccable, su configuración, briefs, revisiones y hooks fueron retirados del proyecto. `PRODUCT.md` conserva el contexto de producto sin fijar paleta ni dirección artística de los experimentos rechazados.
- El sistema visual vigente cubre todo el frontend web implementado: autenticación, Dashboard/Resumen, Bolsillos, formularios, diálogo, navegación y estados asíncronos. Mantiene la dirección clara mineral aprobada y no amplía módulos ni reglas de negocio.
- Las nuevas skills pueden requerir una nueva sesión/recarga de Codex para incorporarse al catálogo de la extensión. La verificación por CLI y archivos no certifica actualización en caliente de la sesión actual.
- Balances derivados del libro, movimientos inmutables por API, reglas financieras en backend, autenticación dual y migraciones de producción manuales se mantienen.
