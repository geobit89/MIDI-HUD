# MIDI HUD — Registro de ramas y numeración global

## Estado de continuidad verificado — 02/12/2026

- **Línea de integración v8:** `integration/consolidacion-181126-v8`, SHA `1cc38d2ef71ea9b69b19c4d66fd1a19a0f7e47ae`.
- **Carril de reparación/QA (no release):** `fix/unified-runtime-20261127`, código QA verificado en `59e35b51a2466d15cbeeba76e0fb0f351b0e48bf` (commit 28/11/2026: `ci(android): publish one-time QA APK prerelease after verification`). No renumerar como v9 ni declarar producción/aceptación física por el nombre o por el commit.
- Comparación v8 → fix: **53 commits adelante, 1 detrás; ramas divergentes**. No fusionar ni promover hasta identificar y reconciliar el commit que falta y revisar el diff completo.
- **`main` permanece separado:** SHA `6e2c41dc29c92b677fce101e4ce553be3959b29c` (25/11/2026).
- **`integration/ios-unified-20261019` permanece histórica/aislada:** SHA `45f39aeced8edc7639f9966e119b2fadcef5d04f` (25/11/2026); no confundir con v8 ni con el carril QA.
- Evidencia documentada en `docs/BIBLIOTECA-UNICA-20261127.md`: CI de Web/Windows/Android/iOS y validación física Web del 27/11. Siguen pendientes aceptación física nativa, Drive bidireccional real en clientes nativos y validación por dispositivo.
- Para SHA `59e35b51a2466d15cbeeba76e0fb0f351b0e48bf` se verificaron cuatro GitHub Actions de evento push, todos `completed/success`: [regresión unificada 46087669955](https://github.com/geobit1989-crypto/MIDI-HUD/actions/runs/46087669955), [Windows QA 46087669937](https://github.com/geobit1989-crypto/MIDI-HUD/actions/runs/46087669937), [Android QA 46087669952](https://github.com/geobit1989-crypto/MIDI-HUD/actions/runs/46087669952) e [iOS y sincronización 46087669949](https://github.com/geobit1989-crypto/MIDI-HUD/actions/runs/46087669949). La API de commit-status no lista estados separados; eso no invalida estos runs. La CI acredita pruebas automatizadas/builds, no login Drive real ni aceptación física nativa.
- La divergencia de un commit está identificada: v8 contiene el commit `1cc38d2ef71ea9b69b19c4d66fd1a19a0f7e47ae` (documentación PCP/QA del 25/11), ausente en la línea fix. Es un commit documental, pero debe integrarse/revisarse conscientemente antes de promover la rama.
- **Regla de promoción:** mantener v8 como línea de integración hasta decisión explícita; fix/ es rama auxiliar de corrección. Tras reconciliar el commit divergente, validar workflow runs del SHA exacto, revisar artefacto/APK, y completar la matriz física antes de cambiar estados de aceptación.


## Registro de base — 18/11/2026 (histórico)

La auditoría encuentra `feature/midi-connection-session`, creada después de las seis ramas registradas: se asigna v7 retrospectivamente, sin renombrarla. Nueva rama de consolidación: `integration/consolidacion-181126-v8` (v8, fecha 18/11/2026), única línea activa para esta entrega. Integra v6 y las correcciones del 18/11; las ramas anteriores se conservan como fuentes e histórico. No se renombra ni modifica `main`.

La URL histórica `/pruebas/v6/` se mantiene por compatibilidad de retornos OAuth; su ruta no determina la versión del código. El commit exacto publicado se registra en `release.json` y en el documento oficial de enlaces de Drive. La siguiente rama genuinamente nueva será v9.

## Registro histórico — 19/10/2026

**Estado:** PR #1–#4 cerrados y conservados; renombrado remoto pendiente de autorización/herramienta.
**Fecha de registro:** 19/10/2026.
**Rama de trabajo única:** `integration/ios-unified-20261019` (versión asignada **v6**).

## Convención

`descripcion-DDMMAA-vN`

- La descripción indica la fase principal, no un módulo obligatorio.
- `DDMMAA` representa la fecha **original de creación** de la rama y no cambia al renombrarla.
- `vN` es un consecutivo **global** para MIDI HUD: no se reinicia cada día.
- Un commit y un renombrado **no crean una nueva versión**. El contador aumenta solo al crear una rama genuinamente nueva.
- Se conserva una única rama activa; las anteriores son referencia/respaldo.
- `main` y `gh-pages` quedan fuera de la numeración y no se renombrarán.
- No se renombrarán por copia + eliminación de referencias: eso podría cerrar PR y duplicar ramas.

## Registro inicial de las 6 ramas auxiliares visibles

La numeración se ha establecido retrospectivamente según las fechas de trabajo que constan en nombres y commits. Git no registra una fecha de creación de rama fiable; antes del renombrado efectivo se verificará cualquier fecha ambigua.

| Versión asignada | Rama existente (sin renombrar) | Nombre de destino propuesto | Estado |
| --- | --- | --- | --- |
| v1 | `feature/motor-midi-v1-20261014` | `feature/motor-midi-141026-v1` | Histórico; PR #1 cerrado |
| v2 | `backup/ble-midi-compat-before-20261015` | `backup/ble-midi-compat-151026-v2` *(fecha de creación a confirmar)* | Respaldo |
| v3 | `feature/ios-drive-sync-20261016` | `feature/ios-drive-sync-161026-v3` | Histórico; PR #2 cerrado; base del PR #4 |
| v4 | `feature/catalog-repertoires-20261018` | `feature/catalog-repertoires-181026-v4` | Histórico |
| v5 | `feature/catalog-playlists-current-20261018` | `feature/catalog-playlists-181026-v5` | Histórico; PR #3 cerrado |
| v6 | `integration/ios-unified-20261019` | `integration/ios-unified-191026-v6` | Única rama activa; PR #4 cerrado |

## Condición para renombrar

Según GitHub Docs, renombrar una rama que es **head** de un PR abierto lo cierra. Por ello **no ejecutar renombrados de las ramas v1/v3/v5/v6 mientras sus PR permanezcan abiertos**, y no crear ramas clonadas como sustitución: se evita perder continuidad del trabajo y disparar nuevos despliegues.

Antes de renombrar la rama activa: cerrar o resolver PR #4 de forma deliberada, comprobar el PR #2 (base), detener integraciones activas, y preparar la actualización de `windows/preparar-midi-hud.ps1`, referencias de documentación y cualquier configuración de CI que nombre literalmente la rama. Después verificar que el SHA del commit de cada rama se mantiene.

Esta asignación inicial **no implica que ya existan los nombres de destino en GitHub**. La próxima rama realmente nueva tendrá el siguiente consecutivo aún no utilizado, inicialmente `v7`, salvo que aparezcan ramas históricas omitidas en la auditoría.
