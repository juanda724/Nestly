/**
 * Página HTML con Leaflet (OpenStreetMap) que se carga dentro del WebView (celular)
 * o de un iframe (navegador). Se comunica con React Native mediante mensajes JSON.
 *
 * Mensajes que recibe:  pines, seleccionar, centrar, editable, ponerPin
 * Mensajes que envía:   listo, pinTocado, mapaTocado, ubicacion, fueraDeZona
 */
export const MAPA_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<style>
  html, body, #mapa { height: 100%; margin: 0; background: #e5e8ec; }
  .pin { background: none; border: 0; }
  .pin svg { filter: drop-shadow(0 2px 2px rgba(0,0,0,.3)); }
  .leaflet-container { font-family: system-ui, sans-serif; }
</style>
</head>
<body>
<div id="mapa"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
  integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<script>
(function () {
  function enviar(m) {
    var texto = JSON.stringify(m);
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(texto); }
    else if (window.parent !== window) { window.parent.postMessage(texto, '*'); }
  }

  var limites = L.latLngBounds([4.47, -75.76], [4.60, -75.62]);
  var mapa = L.map('mapa', {
    center: [4.5339, -75.6811], zoom: 14, minZoom: 12, maxBounds: limites.pad(0.5), tap: true
  });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap'
  }).addTo(mapa);

  // Figura blanca dentro del pin según el tipo de inmueble (iguales a web/src/app/shared/mapa-base.ts)
  var SIMBOLOS = {
    casa: '<path d="M15 7.5 7.5 14H10v6.5h3.6v-4h2.8v4H20V14h2.5z" fill="#fff"/>',
    cama: '<path d="M8 10.5h2v5h11.2a1.3 1.3 0 0 1 1.3 1.3v4.7h-2v-2h-10.5v2H8z" fill="#fff"/>' +
      '<rect x="11" y="12.6" width="4.4" height="2.4" rx="1.1" fill="#fff"/>',
    tienda: '<path d="M9 7.5h12l2 4.5H7z" fill="#fff"/>' +
      '<path d="M8.5 13.2h13V21h-13zM13.3 21v-4.6h3.4V21z" fill="#fff" fill-rule="evenodd"/>',
    maletin: '<path d="M12.6 10.2V8.6c0-.6.5-1.1 1.1-1.1h2.6c.6 0 1.1.5 1.1 1.1v1.6" fill="none" stroke="#fff" stroke-width="1.5"/>' +
      '<rect x="7.5" y="10.2" width="15" height="10.3" rx="1.6" fill="#fff"/>',
    lote: '<rect x="10.2" y="7.2" width="1.5" height="12" fill="#fff"/>' +
      '<path d="M11.7 7.4 19.5 10.4 11.7 13.4z" fill="#fff"/>' +
      '<path d="M6.5 21.2c2.5-1.7 5.4-2.5 8.5-2.5s6 .8 8.5 2.5z" fill="#fff"/>',
    punto: '<circle cx="15" cy="15" r="5.5" fill="#fff"/>'
  };

  function icono(color, grande, simbolo) {
    var w = grande ? 40 : 30, h = grande ? 52 : 40;
    return L.divIcon({
      className: 'pin',
      html: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 40" width="' + w + '" height="' + h + '">' +
        '<path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1z" fill="' + color +
        '" stroke="#fff" stroke-width="2"/>' + (SIMBOLOS[simbolo] || SIMBOLOS.punto) + '</svg>',
      iconSize: [w, h], iconAnchor: [w / 2, h]
    });
  }

  var capa = L.layerGroup().addTo(mapa);
  var marcadores = {};
  var colores = {};
  var simbolos = {};
  var seleccionado = null;
  var modoEdicion = false;
  var pinEditable = null;
  var ultima = null;

  // deUsuario: true si el pin lo puso o movió la persona (no el código al cargar datos)
  function ponerPin(pos, centrar, deUsuario) {
    if (!limites.contains(pos)) { enviar({ tipo: 'fueraDeZona' }); return; }
    if (!pinEditable) {
      pinEditable = L.marker(pos, { draggable: true, icon: icono('#0f766e', true) }).addTo(mapa);
      pinEditable.on('dragend', function () {
        var p = pinEditable.getLatLng();
        if (!limites.contains(p)) {
          pinEditable.setLatLng(ultima);
          enviar({ tipo: 'fueraDeZona' });
          return;
        }
        ultima = p;
        enviar({ tipo: 'ubicacion', lat: p.lat, lng: p.lng, deUsuario: true });
      });
    } else {
      pinEditable.setLatLng(pos);
    }
    ultima = pos;
    if (centrar) { mapa.setView(pos, 17); }
    enviar({ tipo: 'ubicacion', lat: pos.lat, lng: pos.lng, deUsuario: !!deUsuario });
  }

  var acciones = {
    pines: function (m) {
      capa.clearLayers(); marcadores = {}; colores = {}; simbolos = {};
      m.pines.forEach(function (p) {
        var mk = L.marker([p.lat, p.lng], { icon: icono(p.color, p.id === seleccionado, p.simbolo), title: p.titulo || '' });
        mk.on('click', function (e) { L.DomEvent.stopPropagation(e); enviar({ tipo: 'pinTocado', id: p.id }); });
        marcadores[p.id] = mk; colores[p.id] = p.color; simbolos[p.id] = p.simbolo; capa.addLayer(mk);
      });
      if (m.ajustar && m.pines.length) {
        mapa.fitBounds(L.latLngBounds(m.pines.map(function (p) { return [p.lat, p.lng]; })),
          { padding: [40, 40], maxZoom: 16 });
      }
    },
    seleccionar: function (m) {
      if (seleccionado !== null && marcadores[seleccionado]) {
        marcadores[seleccionado].setIcon(icono(colores[seleccionado], false, simbolos[seleccionado])).setZIndexOffset(0);
      }
      seleccionado = m.id;
      var mk = marcadores[m.id];
      if (mk) {
        mk.setIcon(icono(colores[m.id], true, simbolos[m.id])).setZIndexOffset(1000);
        if (m.centrar) { mapa.panTo(mk.getLatLng()); }
      }
    },
    centrar: function (m) { mapa.setView([m.lat, m.lng], m.zoom || mapa.getZoom()); },
    editable: function () { modoEdicion = true; },
    ponerPin: function (m) { ponerPin(L.latLng(m.lat, m.lng), true, false); }
  };

  mapa.on('click', function (e) {
    if (modoEdicion) { ponerPin(e.latlng, false, true); } else { enviar({ tipo: 'mapaTocado' }); }
  });

  function recibir(datos) {
    try {
      var m = typeof datos === 'string' ? JSON.parse(datos) : datos;
      if (m && acciones[m.tipo]) { acciones[m.tipo](m); }
    } catch (e) { /* mensaje ajeno */ }
  }
  window.nestlyRecibir = recibir;
  window.addEventListener('message', function (e) { recibir(e.data); });

  enviar({ tipo: 'listo' });
})();
</script>
</body>
</html>`;
