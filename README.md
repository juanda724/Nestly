# Nestly

Plataforma para consultar en un mapa los inmuebles disponibles en **arriendo** (azul) o **venta** (rojo), y las **habitaciones** en arriendo (morado), en Armenia, Quindío. Se publican casas, apartamentos, apartaestudios, habitaciones, locales, oficinas y lotes. Los propietarios publican sus inmuebles y los interesados los contactan por WhatsApp.

| Módulo     | Descripción                                   | Estado         |
|------------|-----------------------------------------------|----------------|
| `backend/` | API REST en Spring Boot 4 (Java 21) con PostgreSQL | MVP terminado |
| `web/`     | Aplicación web en Angular 22 con Leaflet      | MVP terminado  |
| `mobile/`  | Aplicación móvil en React Native (Expo SDK 58) | MVP terminado |

## Requisitos

- Java 21
- Maven 3.9 o superior
- PostgreSQL 15 o superior (no se requiere en modo demo)
- Node.js 22 o superior

## Inicio rápido (modo demo)

El modo demo ejecuta la API con una base de datos H2 en memoria y datos de ejemplo en Armenia, sin necesidad de PostgreSQL. Los datos se reinician cada vez que se detiene la API. Entre los ejemplos hay una publicación vencida, otra que vence en 3 días, dos habitaciones, un local, una oficina y un lote, para ver todos los estados de vigencia, las tres categorías del mapa y todas las figuras de los pines. Las fechas de publicación de los ejemplos van de hoy a hace más de un mes.

En una terminal:

```powershell
cd backend
mvn spring-boot:test-run
```

En otra terminal:

```powershell
cd web
npm install
npm start
```

La aplicación queda disponible en http://localhost:4200. Cuentas de prueba del modo demo (contraseña `demo12345` en ambas):

| Correo            | Rol           |
|-------------------|---------------|
| `demo@nestly.co`  | Usuario, propietario de las publicaciones de ejemplo |
| `admin@nestly.co` | Administrador |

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
| `GOOGLE_CLIENT_IDS`   | Client IDs de OAuth de Google aceptados, separados por coma. Vacío desactiva el inicio de sesión con Google | ninguno |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Servidor de correo para los avisos de vencimiento. Sin `SMTP_HOST`, los correos se guardan como archivos en lugar de enviarse | ninguno, `587` |
| `CORREO_REMITENTE`    | Remitente de los correos                                          | `Nestly <no-responder@nestly.local>` |
| `NESTLY_URL_WEB`      | Dirección de la web, usada en los enlaces de los correos          | `http://localhost:4200` |
| `CORREOS_DIR`         | Carpeta donde se guardan los correos cuando no hay SMTP           | `backend/data/correos` |
| `CORREO_REDIRIGIR_A`  | Para pruebas: envía todos los correos a esta dirección e indica el destinatario original en el asunto. Obligatorio en modo demo para enviar correos reales | ninguno |

### 3. Ejecución

```powershell
cd backend
mvn spring-boot:run
```

- API: http://localhost:8080
- Documentación interactiva (Swagger UI): http://localhost:8080/swagger-ui.html

## Puesta en marcha de la aplicación web

```powershell
cd web
npm install
npm start
```

La aplicación queda disponible en http://localhost:4200 y se conecta a la API en http://localhost:8080. Más detalles en [web/README.md](web/README.md).

## Puesta en marcha de la aplicación móvil

```powershell
cd mobile
npm install
npx expo start
```

La aplicación se abre en el celular con **Expo Go**, escaneando el código QR que aparece en la terminal. El celular debe estar en la misma red WiFi que el computador. Más detalles, incluida la configuración del firewall de Windows, en [mobile/README.md](mobile/README.md).

### Funcionalidades

- Mapa de Armenia con pines azules (arriendo), rojos (venta) y morados (habitaciones) y lista sincronizada con el mapa. Dentro de cada pin, una figura indica el tipo de inmueble: casa (casas, apartamentos y apartaestudios), cama (habitaciones), tienda (locales), maletín (oficinas) y bandera (lotes).
- Dos filtros combinables: tipo de oferta (arriendo, venta o habitaciones) y, en un desplegable, tipo de inmueble (vivienda, local, oficina o lote). El desplegable se oculta al elegir habitaciones.
- Publicación de habitaciones en arriendo con sus propios datos: baño privado o compartido, amoblada, internet y alimentación incluidos, cantidad de habitaciones disponibles y quién vive en el inmueble.
- Publicación de locales, oficinas y lotes, en arriendo o en venta, con los datos propios de cada tipo.
- Fecha de publicación en cada inmueble: en las tarjetas, relativa ("Publicado hace 9 días"); en el detalle, exacta ("Publicado el 25 de noviembre de 2026").
- Detalle del inmueble con galería de fotos, características, ubicación y botón de contacto por WhatsApp con un mensaje predefinido.
- Registro e inicio de sesión con correo y contraseña o con Google. La consulta y el contacto no requieren cuenta.
- Formulario de publicación con búsqueda de dirección, pin arrastrable, carga de hasta 8 fotos y contacto precargado desde el perfil. El correo de contacto es opcional.
- Gestión de publicaciones propias: edición, renovación y retiro cuando el inmueble se arrienda o se vende.
- Vencimiento a los 60 días: las publicaciones vencidas dejan de mostrarse en el mapa hasta que el propietario las renueva.
- Moderación: el administrador puede eliminar cualquier publicación desde su página de detalle.

## Pruebas

```powershell
cd backend
mvn test
```

```powershell
cd web
npm test
```

Las pruebas de la API utilizan una base de datos H2 en memoria, por lo que no requieren PostgreSQL ni modifican sus datos.

## Endpoints

Las rutas protegidas requieren la cabecera `Authorization: Bearer <token>`, obtenida en el registro o el inicio de sesión.

| Método | Ruta                                     | Acceso                 | Descripción |
|--------|------------------------------------------|------------------------|-------------|
| POST   | `/api/auth/registro`                     | Público                | Registro de una cuenta |
| POST   | `/api/auth/login`                        | Público                | Inicio de sesión; devuelve el token |
| POST   | `/api/auth/google`                       | Público                | Inicio de sesión con el ID token de Google; crea la cuenta si no existe |
| GET    | `/api/usuarios/me`                       | Autenticado            | Perfil del usuario autenticado |
| PUT    | `/api/usuarios/me`                       | Autenticado            | Actualización de nombre y celular |
| GET    | `/api/publicaciones?categoria=VENTA&grupo=OFICINA` | Público    | Publicaciones para el mapa. Filtros opcionales y combinables: `categoria` (`ARRIENDO`, `VENTA` o `HABITACION`; `ARRIENDO` no incluye las habitaciones) y `grupo` (`VIVIENDA`, que incluye las habitaciones; `LOCAL`; `OFICINA`; `LOTE`). Se acepta también el parámetro anterior `tipo=ARRIENDO` o `tipo=VENTA` |
| GET    | `/api/publicaciones/{id}`                | Público                | Detalle con fotos y datos de contacto. Si está vencida, solo la ven el propietario y los administradores |
| POST   | `/api/publicaciones/{id}/renovar`        | Propietario            | Deja la publicación vigente 60 días más, contados desde la renovación |
| POST   | `/api/admin/avisos-vencimiento`          | Administrador          | Ejecuta en el momento la revisión de avisos por correo (normalmente es diaria) |
| GET    | `/api/publicaciones/mias`                | Autenticado            | Publicaciones del usuario autenticado |
| POST   | `/api/publicaciones`                     | Autenticado            | Creación de una publicación |
| PUT    | `/api/publicaciones/{id}`                | Propietario            | Edición de una publicación |
| DELETE | `/api/publicaciones/{id}`                | Propietario o administrador | Retiro de una publicación (inmueble ya arrendado o vendido) |
| POST   | `/api/publicaciones/{id}/fotos`          | Propietario            | Carga de fotos (campo `fotos`; máximo 8, formatos JPG, PNG o WEBP, 8 MB cada una; se guardan reducidas en JPG) |
| DELETE | `/api/publicaciones/{id}/fotos/{fotoId}` | Propietario o administrador | Eliminación de una foto |
| GET    | `/api/fotos/{archivo}`                   | Público                | Descarga de una foto |
| GET    | `/api/geocodificacion?direccion=...`     | Autenticado            | Búsqueda de una dirección para ubicar el inmueble en el mapa |

## Decisiones de diseño

- **Arquitectura por funcionalidad.** En la web, el código se organiza en `core`, `shared` y una carpeta por funcionalidad dentro de `features`. En la API, el código se organiza en los paquetes `auth`, `usuario`, `publicacion`, `foto`, `geocodificacion` y `comun`. Solo se definen interfaces donde se prevé un cambio de proveedor: `FotoStorage` (disco local a almacenamiento en la nube) y `Geocodificador` (OpenStreetMap a Google Maps).
- **Mapas con OpenStreetMap.** Es gratuito y no requiere tarjeta de crédito. La búsqueda localiza la calle, pero no siempre el número exacto de la dirección; por esa razón, el propietario ajusta un pin arrastrable antes de publicar. Solo se aceptan ubicaciones dentro de Armenia.
- **Acceso público.** La consulta del mapa y el contacto con los propietarios no requieren cuenta; la publicación de inmuebles sí.
- **Contacto por publicación.** El nombre y el celular de contacto se almacenan en cada publicación. El formulario los precarga desde el perfil y permite modificarlos.
- **Celulares.** Se aceptan números colombianos de 10 dígitos que inician con 3. El contacto se realiza mediante enlaces `https://wa.me/57<celular>`.
- **Precios.** Se expresan en pesos colombianos, sin decimales. En arriendo corresponden al valor mensual.
- **Fotos.** Hasta 8 por publicación. Al guardarlas, la API las reduce a un lado mayor de 1600 px en JPG (calidad 82 %), respetando la orientación EXIF de los celulares. Una foto de 4 a 8 MB queda en unos cientos de KB, lo que acelera la carga y ahorra datos móviles. Las zonas transparentes de los PNG quedan blancas y se rechazan imágenes de más de 50 megapíxeles.
- **Habitaciones.** Una habitación es una publicación con `tipoInmueble = HABITACION`, siempre en arriendo. Se pinta y se filtra aparte de las casas y apartamentos en arriendo mediante el campo calculado `categoria` (`ARRIENDO`, `VENTA` o `HABITACION`). No usa el número de habitaciones y baños del inmueble completo; en su lugar exige baño privado o compartido, amoblada, internet incluido, alimentación incluida, habitaciones disponibles (1 a 20) y quién vive en el inmueble. Al cambiar el tipo de una publicación, la API descarta los datos que dejan de aplicar. La preferencia de convivencia (por ejemplo, "solo mujeres") no forma parte del formulario ni de los filtros; si el propietario quiere indicarla, la escribe en la descripción. Migración V6.
- **Locales, oficinas y lotes.** Son valores de `tipoInmueble` (`LOCAL`, `OFICINA`, `LOTE`) y se publican en arriendo o en venta, con el color de su operación. Para no llenar el mapa de colores, el color solo indica la operación y el tipo se distingue por la figura del pin y por el desplegable de tipo del mapa (parámetro `grupo`, calculado a partir del tipo, no almacenado). Datos de cada tipo:
  - Local: área en m² y baños (obligatorios), piso y parqueaderos (opcionales).
  - Oficina: área en m² y baños (obligatorios), piso, divisiones y parqueaderos (opcionales).
  - Lote: área en m² (obligatoria), frente y fondo en metros (opcionales). Un lote no tiene piso, baños ni "servicios incluidos en el arriendo".

  El resto de los datos se escribe en la descripción, cuyo texto de ejemplo cambia según el tipo para sugerirlos: si el local está a la calle o en un centro comercial, si es esquinero o tiene mezanine; si la oficina se entrega amoblada; el uso de suelo, la topografía y los servicios públicos del lote. El nombre del campo "conjunto" cambia según el tipo (centro comercial o edificio, edificio, conjunto o condominio). Al cambiar el tipo, la API descarta los datos que dejan de aplicar, igual que con las habitaciones. Bodegas y fincas quedan fuera por ahora: las fincas suelen estar fuera del perímetro de Armenia que se valida. Migraciones V7 (columnas de los tres tipos) y V8 (retira la ubicación del local, el uso de suelo, la topografía y los servicios del lote, y deja `amoblada` solo para las habitaciones).
- **Vencimiento.** Cada publicación queda vigente 60 días desde que se crea o se renueva (`nestly.publicaciones.vigencia-dias`). Al vencer no se borra: deja de aparecer en el mapa, en la lista y en su página pública, y el propietario la sigue viendo en "Mis publicaciones" para renovarla o eliminarla. Desde 7 días antes (`aviso-dias`) se marca como "por vencer". Las renovaciones no se acumulan: siempre cuentan 60 días desde el momento de renovar. El estado lo calcula la API, para no depender de la hora del dispositivo.
- **Fecha de publicación.** Es `creadoEn`, que viene en el resumen y en el detalle. No cambia al editar ni al renovar, para no presentar como reciente un inmueble que lleva tiempo publicado. Las tarjetas la muestran como tiempo relativo ("hoy", "ayer", "hace N días" hasta 30 días y luego "hace N meses") y el detalle como fecha exacta. Los días se cuentan por fecha de calendario en Colombia (UTC-5, sin horario de verano): lo publicado a las 11:00 p. m. del día anterior aparece como "ayer".

## Aviso por correo antes del vencimiento

Todos los días a las 9:00 a. m. (hora de Colombia), la API revisa las publicaciones que vencen en los próximos 7 días y envía un correo al dueño, a la dirección de su cuenta, con la lista de publicaciones y un enlace a "Mis publicaciones".

- Se envía un solo correo por persona, aunque tenga varias publicaciones por vencer.
- Cada vencimiento se avisa una sola vez. Si la publicación se renueva, se vuelve a avisar cuando esté cerca del nuevo vencimiento.
- Si un envío falla, la publicación no se marca como avisada y se reintenta en la revisión siguiente.
- El horario se configura en `nestly.avisos.cron` (`"-"` lo desactiva). Un administrador puede ejecutar la revisión en el momento con `POST /api/admin/avisos-vencimiento`.

### Sin servidor de correo (desarrollo)

Si `SMTP_HOST` no está definido, los correos **no se envían**: se guardan como archivos `.html` en `backend/data/correos` (en el modo demo, en `backend/target/correos-demo`) y se pueden abrir en el navegador. Así se evita enviar correos reales por accidente mientras se prueba. El modo demo ejecuta la revisión al arrancar, por lo que genera el aviso de la publicación de ejemplo que vence en 3 días.

### Con servidor de correo

Para enviar correos reales se definen estas variables antes de iniciar la API. Dos opciones gratuitas para un proyecto pequeño (los límites dependen de las condiciones vigentes de cada servicio):

**Gmail** (requiere verificación en dos pasos y una *contraseña de aplicación*, que se crea en https://myaccount.google.com/apppasswords):

```powershell
$env:SMTP_HOST = "smtp.gmail.com"
$env:SMTP_PORT = "587"
$env:SMTP_USER = "cuenta@gmail.com"
$env:CORREO_REMITENTE = "Nestly <cuenta@gmail.com>"
```

La contraseña de aplicación se ingresa con `Read-Host` para que no quede guardada en el historial de la terminal:

```powershell
$clave = Read-Host "Contraseña de aplicación de Gmail" -AsSecureString; $env:SMTP_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($clave))
```

Gmail muestra la contraseña en cuatro grupos separados por espacios; la API acepta el valor con o sin ellos. Gmail siempre envía desde la cuenta autenticada, por lo que el remitente debe ser esa misma dirección.

**Prueba en modo demo:** las cuentas de ejemplo usan direcciones que no son propias (`demo@nestly.co`), así que en modo demo solo se envían correos reales si además se define `CORREO_REDIRIGIR_A`. Con esa variable, el aviso de la publicación de ejemplo llega a la dirección indicada al iniciar la API:

```powershell
$env:CORREO_REDIRIGIR_A = "cuenta@gmail.com"
```

**Brevo** (servicio de envío de correos con plan gratuito; requiere crear una cuenta y verificar el remitente):

```powershell
$env:SMTP_HOST = "smtp-relay.brevo.com"
$env:SMTP_PORT = "587"
$env:SMTP_USER = "usuario-smtp-de-brevo"
$env:SMTP_PASSWORD = "clave-smtp-de-brevo"
$env:CORREO_REMITENTE = "Nestly <correo-verificado@ejemplo.com>"
```

Las credenciales SMTP son secretas: se definen como variables de entorno y nunca se escriben en el código ni en el repositorio.

## Inicio de sesión con Google

El inicio de sesión con Google está implementado en la API y en la aplicación web, pero permanece desactivado hasta configurar un Client ID. Crear las credenciales es gratuito y no requiere tarjeta de crédito.

### Funcionamiento

1. La aplicación web muestra el botón oficial de Google (Google Identity Services).
2. Google entrega un *ID token* firmado, que la web envía a `POST /api/auth/google`.
3. La API verifica la firma con las llaves públicas de Google, el emisor, la vigencia y que el token esté dirigido a uno de los Client IDs configurados. No se usa ningún secreto.
4. La cuenta se busca por el identificador de Google. Si no existe, se vincula con la cuenta que tenga el mismo correo (Google ya verificó que el correo pertenece a la persona) o se crea una nueva sin contraseña.

### Creación de las credenciales en Google Cloud

1. Ingresar a https://console.cloud.google.com y crear un proyecto, por ejemplo `Nestly`.
2. En **Google Auth Platform** (antes "Pantalla de consentimiento de OAuth"), configurar la aplicación:
   - Nombre de la aplicación: `Nestly`, con un correo de asistencia.
   - Público: **Externo**.
   - Mientras la aplicación esté en modo de prueba, solo pueden ingresar los correos agregados como **usuarios de prueba**.
3. En **Clientes** (o **Credenciales**), crear un **ID de cliente de OAuth** de tipo **Aplicación web** con estos **orígenes de JavaScript autorizados**:
   - `http://localhost`
   - `http://localhost:4200`

   No se necesitan URI de redireccionamiento.
4. Copiar el Client ID (termina en `.apps.googleusercontent.com`) en dos lugares:
   - En la web, en `web/src/app/core/config.ts`, constante `GOOGLE_CLIENT_ID`.
   - En la API, en la variable de entorno `GOOGLE_CLIENT_IDS` antes de iniciarla:

     ```powershell
     $env:GOOGLE_CLIENT_IDS = "123456789-abc.apps.googleusercontent.com"
     ```

El Client ID es un dato público y puede quedar en el repositorio. El *client secret* que muestra Google no se utiliza y no debe incluirse en el código.

### Aplicación móvil

Expo Go no permite el inicio de sesión con Google, porque Google exige que la aplicación tenga su propio identificador de paquete. En la aplicación móvil se habilitará cuando se genere una *development build* con EAS. La API ya acepta varios Client IDs (web, Android e iOS) en `GOOGLE_CLIENT_IDS` para ese momento.

## Trabajo futuro

- Inicio de sesión con Google en la aplicación móvil (requiere una *development build*).
- Enlace en el correo de aviso para renovar la publicación sin iniciar sesión.
- Filtros adicionales por precio, número de habitaciones y barrio.
- Bodegas y fincas como tipos de inmueble (las fincas requieren ampliar la zona permitida más allá de Armenia).
