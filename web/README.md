# Nestly Web

Aplicación web de Nestly construida con Angular 22 y Leaflet (mapas de OpenStreetMap).

## Ejecución

Requiere Node.js 22 o superior y la API en ejecución en `http://localhost:8080` (ver el README principal).

```powershell
npm install
npm start
```

La aplicación queda disponible en http://localhost:4200.

## Comandos

| Comando         | Descripción |
|-----------------|-------------|
| `npm start`     | Servidor de desarrollo con recarga automática |
| `npm run build` | Compilación de producción en `dist/web` |
| `npm test`      | Pruebas unitarias (Vitest) |

## Estructura

```
src/app/
├── core/       Servicios compartidos: API, sesión, interceptor, guardias, modelos y errores
├── shared/     Utilidades: formato de precios, enlaces de WhatsApp, validaciones y mapa base
└── features/
    ├── mapa/               Página principal: mapa, filtros y lista de inmuebles
    ├── detalle/            Detalle con galería, ubicación y contacto por WhatsApp
    ├── publicar/           Formulario para crear y editar publicaciones
    ├── mis-publicaciones/  Publicaciones del usuario autenticado
    ├── perfil/             Datos del usuario
    └── auth/               Ingreso y registro
```

La URL de la API se configura en `src/app/core/config.ts`.
