# Nestly

Plataforma para consultar en un mapa las casas y apartamentos disponibles en **arriendo** (azul) o **venta** (rojo) en Armenia, Quindío. Los propietarios publican sus inmuebles y los interesados los contactan por WhatsApp.

| Módulo     | Descripción                                   | Estado         |
|------------|-----------------------------------------------|----------------|
| `backend/` | API REST en Spring Boot 4 (Java 21) con PostgreSQL | MVP terminado |
| `web/`     | Aplicación web en Angular                     | Pendiente      |
| `mobile/`  | Aplicación móvil en React Native (Expo)       | Pendiente      |

## Requisitos

- Java 21
- Maven 3.9 o superior
- PostgreSQL 15 o superior

## Puesta en marcha de la API

### 1. Creación de la base de datos

La base de datos se crea una sola vez:

```powershell
& "C:\Program Files\PostgreSQL\19\bin\createdb.exe" -U postgres nestly
```

El comando solicita la contraseña del usuario `postgres`. Las tablas se crean automáticamente al iniciar la API mediante migraciones de Flyway.

### 2. Variables de entorno

La configuración sensible se define mediante variables de entorno en la terminal desde la que se inicia la API:

```powershell
$env:DB_PASSWORD = "contraseña-de-postgres"
$env:JWT_SECRET = "frase-larga-de-al-menos-32-caracteres"
$env:NESTLY_ADMIN_EMAILS = "admin@ejemplo.com"
```

| Variable              | Descripción                                                       | Valor por defecto |
|-----------------------|-------------------------------------------------------------------|-------------------|
| `DB_PASSWORD`         | Contraseña de PostgreSQL                                          | vacía             |
| `DB_URL` / `DB_USER`  | URL de conexión y usuario de la base de datos                     | `jdbc:postgresql://localhost:5432/nestly`, `postgres` |
| `JWT_SECRET`          | Clave de firma de los tokens de sesión. Si no se define, se genera una aleatoria y las sesiones se invalidan en cada reinicio | aleatoria |
| `NESTLY_ADMIN_EMAILS` | Correos con rol de administrador, separados por coma (opcional)  | ninguno           |
| `FOTOS_DIR`           | Directorio donde se almacenan las fotos                           | `backend/data/fotos` |

### 3. Ejecución

```powershell
cd backend
mvn spring-boot:run
```

- API: http://localhost:8080
- Documentación interactiva (Swagger UI): http://localhost:8080/swagger-ui.html

### Pruebas

```powershell
cd backend
mvn test
```

Las pruebas de integración utilizan una base de datos H2 en memoria, por lo que no requieren PostgreSQL ni modifican sus datos.

## Endpoints

Las rutas protegidas requieren la cabecera `Authorization: Bearer <token>`, obtenida en el registro o el inicio de sesión.

| Método | Ruta                                     | Acceso                 | Descripción |
|--------|------------------------------------------|------------------------|-------------|
| POST   | `/api/auth/registro`                     | Público                | Registro de una cuenta |
| POST   | `/api/auth/login`                        | Público                | Inicio de sesión; devuelve el token |
| GET    | `/api/usuarios/me`                       | Autenticado            | Perfil del usuario autenticado |
| PUT    | `/api/usuarios/me`                       | Autenticado            | Actualización de nombre y celular |
| GET    | `/api/publicaciones?tipo=ARRIENDO`       | Público                | Publicaciones para el mapa (`tipo` opcional: `ARRIENDO` o `VENTA`) |
| GET    | `/api/publicaciones/{id}`                | Público                | Detalle con fotos y datos de contacto |
| GET    | `/api/publicaciones/mias`                | Autenticado            | Publicaciones del usuario autenticado |
| POST   | `/api/publicaciones`                     | Autenticado            | Creación de una publicación |
| PUT    | `/api/publicaciones/{id}`                | Propietario            | Edición de una publicación |
| DELETE | `/api/publicaciones/{id}`                | Propietario o administrador | Retiro de una publicación (inmueble ya arrendado o vendido) |
| POST   | `/api/publicaciones/{id}/fotos`          | Propietario            | Carga de fotos (campo `fotos`; máximo 6, formatos JPG, PNG o WEBP, 8 MB cada una) |
| DELETE | `/api/publicaciones/{id}/fotos/{fotoId}` | Propietario o administrador | Eliminación de una foto |
| GET    | `/api/fotos/{archivo}`                   | Público                | Descarga de una foto |
| GET    | `/api/geocodificacion?direccion=...`     | Autenticado            | Búsqueda de una dirección para ubicar el inmueble en el mapa |

## Decisiones de diseño

- **Arquitectura por funcionalidad.** El código se organiza en los paquetes `auth`, `usuario`, `publicacion`, `foto`, `geocodificacion` y `comun`. Solo se definen interfaces donde se prevé un cambio de proveedor: `FotoStorage` (disco local a almacenamiento en la nube) y `Geocodificador` (OpenStreetMap a Google Maps).
- **Mapas con OpenStreetMap.** Es gratuito y no requiere tarjeta de crédito. La búsqueda localiza la calle, pero no siempre el número exacto de la dirección; por esa razón, el propietario ajusta un pin arrastrable antes de publicar. Solo se aceptan ubicaciones dentro de Armenia.
- **Acceso público.** La consulta del mapa y el contacto con los propietarios no requieren cuenta; la publicación de inmuebles sí.
- **Contacto por publicación.** El nombre y el celular de contacto se almacenan en cada publicación. El formulario los precarga desde el perfil y permite modificarlos.
- **Celulares.** Se aceptan números colombianos de 10 dígitos que inician con 3. El contacto se realiza mediante enlaces `https://wa.me/57<celular>`.
- **Precios.** Se expresan en pesos colombianos, sin decimales. En arriendo corresponden al valor mensual.

## Trabajo futuro

- Inicio de sesión con Google.
- Vencimiento de publicaciones a los 60 días, con renovación manual.
- Filtros adicionales por precio, número de habitaciones y barrio.
