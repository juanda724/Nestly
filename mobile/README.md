# Nestly Mobile

Aplicación móvil de Nestly para Android e iOS, construida con React Native, Expo SDK 58 y Expo Router. El mapa utiliza Leaflet con OpenStreetMap dentro de un WebView, por lo que no requiere claves de Google Maps.

## Ejecución en un celular (Expo Go)

1. Iniciar la API (ver el README principal; el modo demo es suficiente).
2. Instalar dependencias e iniciar el servidor de desarrollo:

   ```powershell
   npm install
   npx expo start
   ```

3. Instalar **Expo Go** en el celular desde Google Play o App Store.
4. Conectar el celular a la **misma red WiFi** que el computador y escanear el código QR que muestra la terminal (en iOS, con la cámara; en Android, desde Expo Go).

La aplicación detecta automáticamente la IP del computador a partir de la conexión con Expo y usa `http://<IP>:8080` como URL de la API. Para usar otra dirección se define la variable `EXPO_PUBLIC_API_URL` antes de `npx expo start`:

```powershell
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.50:8080"
```

### Firewall de Windows

Si la aplicación muestra "No fue posible conectar con el servidor", es probable que el firewall de Windows esté bloqueando el puerto 8080. La primera vez que se inicia la API, Windows suele preguntar si se permite el acceso a Java: se debe aceptar para **redes privadas**. También se puede crear la regla manualmente desde una terminal de PowerShell con permisos de administrador:

```powershell
New-NetFirewallRule -DisplayName "Nestly API" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
```

## Ejecución en el navegador

```powershell
npx expo start --web
```

La versión web sirve para revisar pantallas y flujos rápidamente; el mapa se muestra en un iframe en lugar de un WebView.

## Comandos

| Comando              | Descripción |
|----------------------|-------------|
| `npx expo start`     | Servidor de desarrollo (código QR para Expo Go) |
| `npx expo start --web` | Versión para navegador |
| `npx tsc --noEmit`   | Verificación de tipos |
| `npx expo lint`      | Análisis estático |
| `npx expo install <paquete>` | Instalación de dependencias compatibles con el SDK |

## Estructura

```
src/
├── app/                        Pantallas (Expo Router)
│   ├── index.tsx               Pantalla principal: mapa y lista de inmuebles
│   ├── publicar.tsx            Formulario para publicar
│   ├── mis-publicaciones.tsx   Publicaciones del usuario
│   ├── perfil.tsx              Datos del usuario
│   ├── publicacion/[id]/       Detalle y edición de una publicación
│   ├── ingresar.tsx            Inicio de sesión
│   └── registro.tsx            Registro
├── components/
│   ├── mapa/                   Mapa Leaflet (WebView en celular, iframe en web) y su puente de mensajes
│   ├── menu-usuario.tsx        Círculo con las iniciales y menú de cuenta (en la parte superior derecha)
│   ├── formulario-publicacion.tsx
│   ├── tarjeta-publicacion.tsx
│   └── ui.tsx                  Botones, campos, opciones, alertas y paneles
└── lib/                        API, sesión, almacenamiento seguro, formato, modelos y tema
```

## Notas técnicas

- La sesión se guarda en el llavero del dispositivo con `expo-secure-store` (en `localStorage` en la versión web).
- Las fotos se eligen con `expo-image-picker` y se suben como `multipart/form-data`.
- Los tipos publicados por `react-native-webview` 14 no son compatibles con React 19.3; `src/components/mapa/mapa-leaflet.tsx` incluye un adaptador tipado. El comportamiento en tiempo de ejecución no cambia.
