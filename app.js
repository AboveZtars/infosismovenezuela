'use strict';

(function () {
  var ESTADOS = {
    abierto: 'Abierto',
    saturado: 'Saturado',
    cerrado: 'Cerrado',
    desconocido: 'Desconocido'
  };

  var els = {
    buscar: document.getElementById('buscar'),
    tipo: document.getElementById('filtro-tipo'),
    region: document.getElementById('filtro-region'),
    resultados: document.getElementById('resultados'),
    resumen: document.getElementById('resumen'),
    actualizado: document.getElementById('actualizado'),
    recursos: document.getElementById('recursos'),
    recursosLista: document.getElementById('recursos-lista')
  };

  var datos = { config: { tipos: [], regiones: [] }, entries: [] };

  // Normaliza texto para búsqueda (minúsculas, sin acentos).
  function norm(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
  }

  // Deja dígitos, + y los símbolos válidos de marcación (* #) para el enlace tel:
  function telHref(tel) {
    return 'tel:' + String(tel == null ? '' : tel).replace(/[^\d+*#]/g, '');
  }

  // ¿La entrada tiene una ubicación física que mapear?
  // Las líneas nacionales, 0800 y códigos cortos (171, 911…) no la tienen.
  function tieneUbicacion(e) {
    if (e.mapa) return true;
    if (!e.region || e.region === 'Nacional') return false;
    var primer = Array.isArray(e.telefono) ? e.telefono[0] : e.telefono;
    if (primer) {
      // Solo aplica a entradas con teléfono: 0800 y códigos cortos no tienen sede.
      var digitos = String(primer).replace(/\D/g, '');
      if (/^0800/.test(digitos)) return false;
      if (digitos.length <= 3) return false;
    }
    // Sin teléfono (p. ej. centros de acopio): se mapea por su dirección.
    return true;
  }

  // Enlace a Google Maps: usa e.mapa si se indica, si no lo arma con nombre + dirección + región.
  function mapaHref(e) {
    if (e.mapa) return e.mapa;
    var query = [e.nombre, e.direccion, e.region, 'Venezuela']
      .filter(Boolean).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(query);
  }

  function capitalizar(s) {
    s = String(s || '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // Etiquetas legibles por tipo (para el filtro y los encabezados de grupo).
  var TIPO_LABEL = {
    hospital: 'Hospital',
    refugio: 'Refugio',
    bomberos: 'Bomberos',
    policia: 'Policía',
    servicio: 'Servicio',
    acopio: 'Centro de acopio'
  };
  function labelTipo(t) { return TIPO_LABEL[t] || capitalizar(t); }

  function llenarSelect(select, valores, labelFn) {
    var label = labelFn || capitalizar;
    var frag = document.createDocumentFragment();
    valores.forEach(function (v) {
      var opt = document.createElement('option');
      opt.value = v;
      opt.textContent = label(v);
      frag.appendChild(opt);
    });
    select.appendChild(frag);
  }

  // Tres estados de confianza:
  //  'verificado'  → corroborado por fuente independiente/oficial (verde)
  //  'comunitaria' → del tweet reciente, sin confirmar por llamada (ámbar)
  //  'sinverificar'→ sin fuente (rojo)
  function estadoVerificacion(e) {
    if (e.verificado === true) return 'verificado';
    var tieneFuente = e.fuente && e.fuente !== 'PENDIENTE';
    if (e.verificado === false) return tieneFuente ? 'comunitaria' : 'sinverificar';
    return (e.fecha_verificacion && tieneFuente) ? 'verificado' : 'sinverificar';
  }

  var BADGES = {
    verificado: { clase: 'badge-verificado', texto: '✓ Verificado' },
    comunitaria: { clase: 'badge-comunitaria', texto: 'Fuente comunitaria' },
    sinverificar: { clase: 'badge-sinverificar', texto: 'SIN VERIFICAR' }
  };

  function crearTarjeta(e) {
    var card = document.createElement('article');
    card.className = 'tarjeta';

    var cab = document.createElement('div');
    cab.className = 'tarjeta-cabecera';

    var h3 = document.createElement('h3');
    h3.className = 'tarjeta-nombre';
    h3.textContent = e.nombre || 'Sin nombre';
    cab.appendChild(h3);

    var estado = (e.estado_operativo || 'desconocido').toLowerCase();
    if (ESTADOS[estado]) {
      var bEstado = document.createElement('span');
      bEstado.className = 'badge badge-estado-' + estado;
      bEstado.textContent = ESTADOS[estado];
      cab.appendChild(bEstado);
    }

    var badge = BADGES[estadoVerificacion(e)];
    if (badge) {
      var bV = document.createElement('span');
      bV.className = 'badge ' + badge.clase;
      bV.textContent = badge.texto;
      cab.appendChild(bV);
    }

    card.appendChild(cab);

    if (e.direccion || e.region) {
      var meta = document.createElement('p');
      meta.className = 'tarjeta-meta';
      meta.textContent = [e.direccion, e.region].filter(Boolean).join(' · ');
      card.appendChild(meta);
    }

    if (e.nota) {
      var nota = document.createElement('p');
      nota.className = 'tarjeta-nota';
      nota.textContent = e.nota;
      card.appendChild(nota);
    }

    // telefono puede ser una cadena o una lista de cadenas.
    var telefonos = Array.isArray(e.telefono)
      ? e.telefono
      : (e.telefono ? [e.telefono] : []);
    telefonos.forEach(function (tel) {
      var a = document.createElement('a');
      a.className = 'btn-llamar';
      a.href = telHref(tel);
      a.setAttribute('aria-label', 'Llamar a ' + (e.nombre || '') + ' ' + tel);
      a.innerHTML = '<span aria-hidden="true">📞</span> Llamar ' +
        '<span class="tel"></span>';
      a.querySelector('.tel').textContent = tel;
      card.appendChild(a);
    });

    // Números alternativos (de otras fuentes, posiblemente desactualizadas).
    if (Array.isArray(e.telefono_alt) && e.telefono_alt.length) {
      var cap = document.createElement('p');
      cap.className = 'alt-cap';
      cap.textContent = 'Nº alternativo (otra fuente):';
      card.appendChild(cap);
      e.telefono_alt.forEach(function (tel) {
        var b = document.createElement('a');
        b.className = 'btn-llamar btn-alt';
        b.href = telHref(tel);
        b.setAttribute('aria-label', 'Llamar a ' + (e.nombre || '') + ' (alternativo) ' + tel);
        b.innerHTML = '<span aria-hidden="true">📞</span> Llamar ' +
          '<span class="tel"></span>';
        b.querySelector('.tel').textContent = tel;
        card.appendChild(b);
      });
    }

    if (tieneUbicacion(e)) {
      var mapa = document.createElement('a');
      mapa.className = 'btn-mapa';
      mapa.href = mapaHref(e);
      mapa.target = '_blank';
      mapa.rel = 'noopener noreferrer';
      mapa.setAttribute('aria-label', 'Abrir ' + (e.nombre || '') + ' en Google Maps');
      mapa.innerHTML = '<span aria-hidden="true">📍</span> Ver en Google Maps';
      card.appendChild(mapa);
    }

    var fuente = document.createElement('p');
    fuente.className = 'tarjeta-fuente';
    var fuenteTxt = e.fuente && e.fuente !== 'PENDIENTE' ? e.fuente : 'sin fuente';
    var fechaTxt = e.fecha_verificacion
      ? 'verificado ' + e.fecha_verificacion
      : 'sin fecha de verificación';
    fuente.textContent = 'Fuente: ' + fuenteTxt + ' · ' + fechaTxt;
    card.appendChild(fuente);

    return card;
  }

  function filtrar() {
    var q = norm(els.buscar.value.trim());
    var tipo = els.tipo.value;
    var region = els.region.value;

    return datos.entries.filter(function (e) {
      if (tipo && e.tipo !== tipo) return false;
      // Las entradas "Nacional" se muestran siempre, sin importar la región.
      if (region && e.region !== region && e.region !== 'Nacional') return false;
      if (q) {
        var hay = norm(e.nombre) + ' ' + norm(e.direccion) + ' ' + norm(e.region);
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var lista = filtrar();
    els.resultados.innerHTML = '';

    els.resumen.textContent = lista.length === 1
      ? '1 resultado'
      : lista.length + ' resultados';

    if (lista.length === 0) {
      var vacio = document.createElement('p');
      vacio.className = 'estado-vacio';
      vacio.textContent = 'Sin resultados. Prueba con otra búsqueda o quita filtros.';
      els.resultados.appendChild(vacio);
      return;
    }

    // Agrupa por tipo, en el orden definido en config.tipos.
    var orden = datos.config.tipos.slice();
    var porTipo = {};
    lista.forEach(function (e) {
      var t = e.tipo || 'otros';
      (porTipo[t] = porTipo[t] || []).push(e);
      if (orden.indexOf(t) === -1) orden.push(t);
    });

    var frag = document.createDocumentFragment();
    orden.forEach(function (t) {
      var grupo = porTipo[t];
      if (!grupo || !grupo.length) return;

      var sec = document.createElement('section');
      sec.className = 'grupo-tipo';

      var titulo = document.createElement('h2');
      titulo.className = 'grupo-titulo';
      titulo.textContent = labelTipo(t) + ' (' + grupo.length + ')';
      sec.appendChild(titulo);

      grupo.forEach(function (e) { sec.appendChild(crearTarjeta(e)); });
      frag.appendChild(sec);
    });
    els.resultados.appendChild(frag);
  }

  // Renderiza la sección de páginas de ayuda (recursos externos).
  function renderRecursos() {
    if (!els.recursos || !els.recursosLista) return;
    var lista = Array.isArray(datos.recursos) ? datos.recursos : [];
    if (!lista.length) return;
    var frag = document.createDocumentFragment();
    lista.forEach(function (r) {
      if (!r.url) return;
      var a = document.createElement('a');
      a.className = 'recurso-link';
      a.href = r.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      var nombre = document.createElement('span');
      nombre.className = 'recurso-nombre';
      nombre.textContent = r.nombre || r.url;
      var desc = document.createElement('span');
      desc.className = 'recurso-desc';
      desc.textContent = r.descripcion || '';
      a.appendChild(nombre);
      a.appendChild(desc);
      frag.appendChild(a);
    });
    els.recursosLista.appendChild(frag);
    els.recursos.hidden = false;
  }

  function init(data) {
    datos = data;
    if (!datos.config) datos.config = { tipos: [], regiones: [] };
    if (!Array.isArray(datos.entries)) datos.entries = [];

    if (els.actualizado && datos.actualizado) {
      els.actualizado.textContent = datos.actualizado;
    }

    llenarSelect(els.tipo, datos.config.tipos || [], labelTipo);
    llenarSelect(els.region, datos.config.regiones || []);

    els.buscar.addEventListener('input', render);
    els.tipo.addEventListener('change', render);
    els.region.addEventListener('change', render);

    render();
    renderRecursos();
  }

  function mostrarError() {
    els.resultados.innerHTML =
      '<p class="estado-error">No se pudieron cargar los datos. ' +
      'Revisa tu conexión e inténtalo de nuevo.</p>';
    els.resumen.textContent = '';
  }

  fetch('data.json', { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(init)
    .catch(mostrarError);

  // Registro del service worker (PWA / offline).
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sin SW */ });
    });
  }
})();
