# Nestly

Mapa de casas y apartamentos en **arriendo** (azul) o **venta** (rojo) en Armenia, Quindío.

| Carpeta    | Qué es                                  | Estado        |
|------------|-----------------------------------------|---------------|
| `backend/` | API en Spring Boot 4 (Java 21) + PostgreSQL | MVP listo |
| `web/`     | Página web en Angular                    | Pendiente     |
| `mobile/`  | App en React Native (Expo)               | Pendiente     |

## Cómo arrancar la API

### 1. Crear la base de datos (solo la primera vez)

```powershell
& "C:\Program Files\PostgreSQL\19\bin\createdb.exe" -U postgres nestly
```

Se pedirá la contraseña del usuario `postgres`. Las tablas las crea la API sola al arrancar (Flyway).

### 2. Variables de entorno

En la terminal donde arrancará la API:

```powershell
$env:DB_PASSWORD = "tu-contraseña-de-postgres"
$env:JWT_SECRET = "una-frase-larga-de-al-menos-32-caracteres"
$env:NESTLY_ADMIN_EMAILS = "tu-correo@ejemplo.com"   # opcional: quién es administrador
```

| Variable              | Para qué sirve                                         | Por defecto |
|-----------------------|--------------------------------------------------------|-------------|
| `DB_PASSWORD`         | Contraseña de PostgreSQL                               | vacía       |
| `DB_URL` / `DB_USER`  | Otra base de datos u otro usuario                      | `localhost:5432/nestly`, `postgres` |
| `JWT_SECRET`          | Firma las sesiones. Sin él, las sesiones se cierran al reiniciar | aleatorio |
| `NESTLY_ADMIN_EMAILS` | Correos con rol de administrador (separados por coma)  | ninguno     |
| `FOTOS_DIR`           | Carpeta donde se guardan las fotos                     | `backend/data/fotos` |

### 3. Arrancar

```powershell
cd backend
mvn spring-boot:run
```

- API: http://localhost:8080
- Documentación interactiva (Swagger): http://localhost:8080/swagger-ui.html

### Pruebas

```powershell
cd backend
mvn test
```

Usan una base de datos en memoria (H2).

## Endpoints

| Método | Ruta                                   | Sesión | Para qué |
|--------|----------------------------------------|--------|----------|
| POST   | `/api/auth/registro`                   | No     | Crear cuenta |
| POST   | `/api/auth/login`                      | No     | Iniciar sesión (devuelve el token) |
| GET    | `/api/usuarios/me`                     | Sí     | Ver mi perfil |
| PUT    | `/api/usuarios/me`                     | Sí     | Editar nombre y celular |
| GET    | `/api/publicaciones?tipo=ARRIENDO`     | No     | Puntos del mapa (`tipo` opcional: `ARRIENDO` o `VENTA`) |
| GET    | `/api/publicaciones/{id}`              | No     | Detalle con fotos y contacto |
| GET    | `/api/publicaciones/mias`              | Sí     | Mis publicaciones |
| POST   | `/api/publicaciones`                   | Sí     | Publicar |
| PUT    | `/api/publicaciones/{id}`              | Dueño  | Editar |
| DELETE | `/api/publicaciones/{id}`              | Dueño o admin | Retirar (ya se arrendó o vendió) |
| POST   | `/api/publicaciones/{id}/fotos`        | Dueño  | Subir fotos (campo `fotos`, máx. 6, JPG/PNG/WEBP, 8 MB c/u) |
| DELETE | `/api/publicaciones/{id}/fotos/{fotoId}` | Dueño o admin | Borrar una foto |
| GET    | `/api/fotos/{archivo}`                 | No     | Ver una foto |
| GET    | `/api/geocodificacion?direccion=...`   | Sí     | Buscar una dirección para poner el pin |

El token se envía en la cabecera `Authorization: Bearer <token>`.


