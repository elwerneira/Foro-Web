# Entre Líneas

Frontend del sistema de foros para la Evaluación Final Transversal de Desarrollo Full Stack III. Usa Angular, formularios reactivos y Bootstrap, y consume tres microservicios Spring Boot que guardan en Oracle Cloud.

## Iniciar

Primero deben estar iniciados `usuarios` (8081), `foro` (8082) y `moderacion` (8083). Después, en PowerShell desde esta carpeta:

```powershell
npm.cmd ci
```

```powershell
npm.cmd start
```

Abrir http://localhost:4200. `proxy.conf.json` dirige `/api/usuarios`, `/api/foro` y `/api/moderacion` a cada microservicio.

## Pruebas, cobertura y SonarQube

Karma y Jasmine con ChromeHeadless. Las pruebas simulan las API, así que no necesitan los servicios ni modifican Oracle. Fallan si la cobertura baja de 80%.

```powershell
npm.cmd run test:coverage
```

El informe queda en `coverage/foro-web/index.html`.

Para SonarQube local, sin Docker, iniciar el servidor, crear en http://127.0.0.1:9000/account/security un *Global Analysis Token* y guardarlo en `.sonar-local.json` (privado, ignorado por Git):

```json
{ "host": "http://127.0.0.1:9000", "token": "PEGAR_TOKEN" }
```

```powershell
npm.cmd run sonar
```

## Cuentas de práctica

| Rol | Correo | Clave |
| --- | --- | --- |
| Administrador | admin@foro.cl | AdminDemo2026! |
| Usuario | ana@foro.cl | AnaDemo2026! |
| Usuario | luis@foro.cl | LuisDemo2026! |

Son cuentas académicas. La sesión usa Basic Auth y se guarda en `sessionStorage`: sobrevive a una recarga y se borra al salir o cerrar la pestaña. La recuperación de contraseña muestra el código en pantalla porque no hay servidor de correo.

## Qué se puede demostrar

- Inicio de sesión, registro, recuperación de contraseña, modificación de perfil y eliminación de cuenta.
- Al menos cinco categorías; búsqueda; listado y detalle de temas.
- Crear, editar y eliminar temas y comentarios propios.
- Administrador: banear y restaurar temas y comentarios con motivo, crear y editar categorías.
- Contraseñas: 10 a 64 caracteres, mayúscula, minúscula, número, símbolo y sin espacios, validado en el front y en Usuarios.
- Grid Bootstrap de 12 columnas para móvil, tablet y escritorio.

## Cómo está organizado

`models.ts` define las entidades, `foro-store.ts` llama a las API y mantiene las colecciones, `auth.interceptor.ts` agrega la autenticación y `pages` tiene las pantallas. `ForoStore` es una sola instancia (`providedIn: 'root'`, patrón Singleton) y los componentes reciben sus cambios desde un `BehaviorSubject` (patrón Observer).

## Docker

Levanta la web y los tres microservicios. Las carpetas `usuarios`, `foro` y `moderacion` deben estar junto a `foro-web`, cada una con su wallet y su `config/application-local.properties`, que no se entregan en Git ni en el ZIP.

```powershell
docker compose up -d --build
```

Abrir http://localhost:4600. Nginx dirige `/api/...` a cada contenedor. Para detener: `docker compose down`.

En cada microservicio, la cobertura se genera con `.\mvnw.cmd verify` (JaCoCo, informe en `target/site/jacoco`).
