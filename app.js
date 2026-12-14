(function () {
  "use strict";
  var D = window.DATOS;
  var cont = document.getElementById("contenido");
  document.getElementById("fecha").textContent = D.fecha;

  var porId = {};
  D.revistas.forEach(function (r) { porId[r.id] = r; });

  var LETRAS = ["A", "B", "C", "D", "E", "N"];
  function ver(l) { return l === "N" ? "?" : l; }

  // Estado de los filtros (se conserva al cambiar de vista)
  var fr = { indice: null, acceso: null, recibe: null, idioma: null, area: null };
  var fa = { teoria: [], acceso: null, idioma: null, lectura: null };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function marcasRevista(r) {
    return '<div class="marcas">' +
      '<span class="marca ' + (r.indice === "Scopus" ? "m-scopus" : "m-wos") + '">' + esc(r.indice) + "</span>" +
      '<span class="marca ' + (r.acceso === "Abierta" ? "m-abierta" : "m-pago") + '">' + esc(r.acceso) + "</span>" +
      '<span class="marca ' + (r.recibe === "Explícito" ? "m-explicito" : "m-inferido") + '">' +
      (r.recibe === "Explícito" ? "Lo declara" : "Inferido") + "</span></div>";
  }

  function chips(titulo, estado, clave, opciones, multiple) {
    var h = '<div class="grupo"><span>' + titulo + "</span>";
    opciones.forEach(function (o) {
      var activo = multiple ? estado[clave].indexOf(o[0]) >= 0 : estado[clave] === o[0];
      h += '<button class="chip" type="button" aria-pressed="' + activo + '" data-clave="' + clave +
        '" data-valor="' + esc(o[0]) + '"' + (multiple ? " data-multiple" : "") + ">" + esc(o[1]) + "</button>";
    });
    return h + "</div>";
  }

  function conectarChips(estado, pintar) {
    cont.querySelectorAll("button.chip").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.clave, v = b.dataset.valor;
        if (b.hasAttribute("data-multiple")) {
          var i = estado[k].indexOf(v);
          if (i >= 0) estado[k].splice(i, 1); else estado[k].push(v);
        } else {
          estado[k] = estado[k] === v ? null : v;
        }
        pintar();
      });
    });
    var l = cont.querySelector(".limpiar");
    if (l) l.addEventListener("click", function () {
      Object.keys(estado).forEach(function (k) { estado[k] = Array.isArray(estado[k]) ? [] : null; });
      pintar();
    });
  }

  function hayFiltro(estado) {
    return Object.keys(estado).some(function (k) {
      return Array.isArray(estado[k]) ? estado[k].length : estado[k] !== null;
    });
  }

  function cuentaTeoria(arts) {
    var c = {};
    LETRAS.forEach(function (l) { c[l] = 0; });
    arts.forEach(function (a) { c[a.teoria]++; });
    return c;
  }

  function barraTeoria(arts) {
    var c = cuentaTeoria(arts), h = '<div class="barra" role="img" aria-label="Cómo entra la teoría: ' +
      LETRAS.map(function (l) { return ver(l) + " " + c[l]; }).join(", ") + '">';
    LETRAS.forEach(function (l) {
      if (c[l]) h += '<div class="t' + l + '" style="flex:' + c[l] + '">' + c[l] + "</div>";
    });
    h += '</div><div class="leyenda">';
    LETRAS.forEach(function (l) {
      h += '<span><i class="t' + l + '"></i>' + ver(l) + ". " + esc(D.teoria[l]) + "</span>";
    });
    return h + "</div>";
  }

  function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

  function bloquePdf(a) {
    var p = a.pdf;
    if (!p) return "";
    var ext = (p.paginas ? p.paginas + " páginas, " : "") + "unas " + miles(p.palabras) + " palabras sin contar referencias";
    return '<dl class="pdf">' +
      "<dt>Método que declara</dt><dd>" + esc(p.metodo) + "</dd>" +
      "<dt>Autores y conceptos que cita</dt><dd>" + esc(p.referentes) + "</dd>" +
      "<dt>Extensión</dt><dd>" + ext + "</dd>" +
      "<dt>De la lectura</dt><dd>" + esc(p.nota) + "</dd></dl>";
  }

  function resumenExtension(arts) {
    var w = arts.filter(function (a) { return a.pdf; }).map(function (a) { return a.pdf.palabras; }).sort(function (x, y) { return x - y; });
    if (w.length < 3) return "";
    var med = w.length % 2 ? w[(w.length - 1) / 2] : Math.round((w[w.length / 2 - 1] + w[w.length / 2]) / 200) * 100;
    return '<p class="bajada">Extensión de los ' + w.length + " ejemplos leídos en PDF: entre " + miles(w[0]) + " y " + miles(w[w.length - 1]) +
      " palabras, con la mitad por debajo de " + miles(med) + ". Son conteos automáticos sin referencias, aproximados.</p>";
  }

  function itemArticulo(a, conRevista) {
    var enlace = /^https:\/\/doi\.org\//.test(a.enlace) ? "Abrir por DOI" : "Abrir en la revista";
    var h = '<li class="articulo"><div class="letra t' + a.teoria + '" title="' + esc(D.teoria[a.teoria]) + '">' + ver(a.teoria) + "</div><div>" +
      "<h3>" + esc(a.titulo) + "</h3>" +
      '<p class="meta">' + esc(a.autores) + " (" + a.anio + ")" +
      (conRevista ? " · <a href=\"#revista/" + a.revista + "\">" + esc(porId[a.revista].corto) + "</a>" : "") +
      " · " + esc(a.medio) + "</p>" +
      "<p>" + esc(a.que_hace) + "</p>" +
      (a.observaciones ? '<p class="obs">Nota: ' + esc(a.observaciones) + "</p>" : "") +
      bloquePdf(a) +
      '<div class="marcas">' +
      '<span class="marca m-neutra">' + ver(a.teoria) + ". " + esc(D.teoria[a.teoria]) + "</span>" +
      '<span class="marca ' + (a.lectura === "C" ? "m-completo" : a.lectura === "P" ? "m-parcial" : a.lectura === "T" ? "m-aviso" : "m-neutra") + '">' +
      (a.lectura === "C" ? "Leído completo" : a.lectura === "P" ? "Leído en el PDF: resumen, método y cierre" : a.lectura === "T" ? "Sin resumen: solo título y sección" : "Clasificado por el resumen") + "</span>" +
      '<span class="marca ' + (a.acceso === "A" ? "m-abierta" : "m-pago") + '">' + (a.acceso === "A" ? "Abierto" : "De pago") + "</span>" +
      '<span class="marca m-neutra">' + esc(a.idioma) + "</span>" +
      '<a href="' + esc(a.enlace) + '" target="_blank" rel="noopener">' + enlace + "</a>" +
      "</div></div></li>";
    return h;
  }

  // ---------- Vista: revistas ----------
  function vistaRevistas() {
    var lista = D.revistas.filter(function (r) {
      return (!fr.indice || r.indice === fr.indice) &&
        (!fr.acceso || r.acceso === fr.acceso) &&
        (!fr.recibe || r.recibe === fr.recibe) &&
        (!fr.idioma || r.idiomas_cod.indexOf(fr.idioma) >= 0) &&
        (!fr.area || r.area === fr.area || r.area === "ambas");
    });
    var n = function (f) { return D.revistas.filter(f).length; };
    var h = "<h2>¿Dónde se publica investigación-creación?</h2>" +
      '<p class="bajada">Revistas indexadas de arte y diseño en las que encontramos artículos que parten de la obra, el oficio o el proyecto de quien escribe.</p>' +
      '<div class="cifras">' +
      '<div class="cifra"><b>' + D.revistas.length + "</b><span>revistas</span></div>" +
      '<div class="cifra"><b>' + n(function (r) { return r.indice === "Scopus"; }) + "</b><span>en Scopus</span></div>" +
      '<div class="cifra"><b>' + n(function (r) { return r.indice === "Web of Science"; }) + "</b><span>solo en Web of Science</span></div>" +
      '<div class="cifra"><b>' + n(function (r) { return r.acceso === "Abierta"; }) + "</b><span>de acceso abierto</span></div>" +
      '<div class="cifra"><b>' + n(function (r) { return r.idiomas_cod.indexOf("es") >= 0; }) + "</b><span>reciben español</span></div>" +
      '<div class="cifra"><b>' + D.articulos.length + "</b><span>artículos de ejemplo</span></div>" +
      "</div>" +
      '<div class="filtros">' +
      chips("Índice", fr, "indice", [["Scopus", "Scopus"], ["Web of Science", "Web of Science"]]) +
      chips("Acceso", fr, "acceso", [["Abierta", "Abierta"], ["De pago", "De pago"]]) +
      chips("Idioma que recibe", fr, "idioma", [["es", "Español"], ["en", "Inglés"], ["pt", "Portugués"], ["otros", "Otros"]]) +
      chips("Especialidad", fr, "area", [["artes", "Artes"], ["diseno", "Diseño"]]) +
      chips("Investigación-creación", fr, "recibe", [["Explícito", "La revista lo declara"], ["Inferido", "Inferido por lo que publica"]]) +
      "</div>" +
      '<p class="conteo">' + lista.length + " de " + D.revistas.length + " revistas" +
      (hayFiltro(fr) ? '<button class="limpiar" type="button">Quitar filtros</button>' : "") + "</p>" +
      '<div class="rejilla">';
    lista.forEach(function (r) {
      h += '<a class="tarjeta" href="#revista/' + r.id + '">' +
        "<h3>" + esc(r.nombre) + "</h3>" +
        '<div class="editor">' + esc(r.editor) + "</div>" +
        marcasRevista(r) +
        "<div>" + esc(r.especialidad) + " · " + esc(r.idiomas) + "</div>" +
        '<div class="abajo"><span><b>' + r.ejemplos + "</b> " + (r.ejemplos === 1 ? "ejemplo" : "ejemplos") + "</span><span>Ver ficha →</span></div></a>";
    });
    h += "</div>";
    if (!lista.length) h += '<p class="vacio">Ninguna revista cumple todos los filtros.</p>';
    cont.innerHTML = h;
    conectarChips(fr, vistaRevistas);
  }

  // ---------- Ficha ampliada (datos de la página de la revista) ----------
  function fila(nombre, valor, dudoso) {
    return "<tr><th>" + nombre + "</th><td>" +
      (valor ? esc(valor) : '<span class="nd">' + (dudoso ? "Sin verificar" : "La página consultada no lo indica") + "</span>") + "</td></tr>";
  }
  function fichaAmpliada(r) {
    var f = r.ficha, h = '<section class="ampliada"><h3>Qué dice la revista de sí misma</h3>';
    if (f.aviso) h += '<p class="aviso"><b>Ojo:</b> ' + esc(f.aviso) + "</p>";
    if (f.alcance) h += '<p class="alcance">' + esc(f.alcance) + "</p>";
    if (f.cita) h += '<blockquote>«' + esc(f.cita) + "»</blockquote>";
    h += '<table class="tabla-ficha">' +
      fila("Qué tipos de texto recibe", f.tipos, f.no_verificado) +
      fila("Extensión", f.extension, f.no_verificado) +
      fila("Imágenes y formatos no textuales", f.no_textual, f.no_verificado) +
      fila("Idioma de los envíos", f.idioma_envio, f.no_verificado) +
      fila("Costos para el autor", f.costos, f.no_verificado) +
      fila("Revisión y plazos", f.revision, f.no_verificado) +
      fila("Periodicidad", f.periodicidad, f.no_verificado) +
      fila("Editorial", f.editorial, f.no_verificado) +
      fila("ISSN", f.issn, f.no_verificado) +
      "<tr><th>Cuartil en Scimago</th><td>" + (f.scimago
        ? esc(f.scimago.cuartil) + ". SJR " + esc(f.scimago.sjr) + ". Cobertura " + esc(f.scimago.cobertura) +
          ' (<a href="' + esc(f.scimago.url) + '" target="_blank" rel="noopener">Scimago</a>)'
        : '<span class="nd">No aplica: Scimago solo lista revistas de Scopus</span>') + "</td></tr>" +
      "</table>";
    if (f.no_verificado) h += '<p class="noverif"><b>Sin verificar:</b> ' + esc(f.no_verificado) + "</p>";
    h += '<p class="fuentes">Fuentes, consultadas el ' + esc(D.fecha) + " con lectura automatizada: " +
      f.fuentes.map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + "</a>"; }).join(" · ") + "</p></section>";
    return h;
  }

  // ---------- Vista: ficha de revista ----------
  function vistaRevista(id) {
    var r = porId[id];
    if (!r) { location.hash = "#revistas"; return; }
    var arts = D.articulos.filter(function (a) { return a.revista === id; });
    var inferido = r.recibe !== "Explícito";
    var h = '<a class="volver" href="#revistas">← Todas las revistas</a>' +
      "<h2>" + esc(r.nombre) + "</h2>" +
      '<p class="bajada">' + esc(r.editor) + " · " + esc(r.especialidad) + "</p>" +
      marcasRevista(r) +
      '<div class="datos-revista">' +
      '<div class="caja' + (inferido ? " inferido" : "") + '"><small>¿Recibe investigación-creación?</small><p><b>' +
      (inferido ? "Inferido por lo que publica; la revista no lo nombra así" : "Sí, la revista lo declara") + "</b></p><p>" + esc(r.evidencia) + "</p></div>" +
      '<div class="caja"><small>Indexación</small><p>' + esc(r.indice_detalle) + "</p></div>" +
      '<div class="caja"><small>Acceso e idiomas</small><p>' + esc(r.acceso_detalle) + "</p><p>" + esc(r.idiomas) + "</p></div>" +
      (r.observaciones ? '<div class="caja"><small>Reparo</small><p>' + esc(r.observaciones) + "</p></div>" : "") +
      "</div>" + fichaAmpliada(r) +
      "<h3>" + arts.length + (arts.length === 1 ? " artículo de ejemplo" : " artículos de ejemplo") + "</h3>" +
      barraTeoria(arts) +
      resumenExtension(arts) +
      '<ul class="articulos">' + arts.map(function (a) { return itemArticulo(a, false); }).join("") + "</ul>";
    cont.innerHTML = h;
    window.scrollTo(0, 0);
  }

  // ---------- Vista: artículos ----------
  function vistaArticulos() {
    var lista = D.articulos.filter(function (a) {
      return (!fa.teoria.length || fa.teoria.indexOf(a.teoria) >= 0) &&
        (!fa.acceso || a.acceso === fa.acceso) &&
        (!fa.lectura || a.lectura === fa.lectura) &&
        (!fa.idioma || a.idioma.split("/").indexOf(fa.idioma) >= 0);
    });
    var h = "<h2>¿Qué artículos reciben?</h2>" +
      '<p class="bajada">Artículos en los que los autores parten de su propia obra, oficio o proyecto. La letra indica cómo entra la teoría. Para el taller, A y B son los mejores ejemplos.</p>' +
      '<div class="filtros">' +
      chips("Cómo entra la teoría", fa, "teoria", LETRAS.map(function (l) { return [l, ver(l) + ". " + D.teoria[l]]; }), true) +
      chips("Acceso", fa, "acceso", [["A", "Abierto"], ["P", "De pago"]]) +
      chips("Idioma del artículo", fa, "idioma", [["ES", "Español"], ["EN", "Inglés"], ["PT", "Portugués"]]) +
      chips("Qué se leyó", fa, "lectura", [["C", "Texto completo"], ["P", "Resumen, método y cierre"], ["R", "Solo el resumen"], ["T", "Sin resumen"]]) +
      "</div>" +
      '<p class="conteo">' + lista.length + " de " + D.articulos.length + " artículos" +
      (hayFiltro(fa) ? '<button class="limpiar" type="button">Quitar filtros</button>' : "") + "</p>";
    if (lista.length) {
      h += barraTeoria(lista) + '<ul class="articulos">' + lista.map(function (a) { return itemArticulo(a, true); }).join("") + "</ul>";
    } else {
      h += '<p class="vacio">Ningún artículo cumple todos los filtros.</p>';
    }
    cont.innerHTML = h;
    conectarChips(fa, vistaArticulos);
  }

  // ---------- Vista: cómo leer ----------
  function vistaComoLeer() {
    var c = cuentaTeoria(D.articulos);
    var completos = D.articulos.filter(function (a) { return a.lectura === "C"; });
    var h = "<h2>Cómo leer estos datos</h2><div class=\"prosa\">" +
      "<h3>Qué entra</h3><ul>" +
      "<li>Una revista entra si está en Scopus o en Web of Science y si en ella encontramos artículos de práctica propia.</li>" +
      "<li>Un artículo entra si los autores parten de su propia obra, oficio o proyecto. La docencia propia también cuenta y se anota.</li>" +
      "<li>No se rellenó: donde una revista tiene pocos ejemplos, es porque se revisó poco o porque publica poco de este tipo. La ficha de cada revista lo dice.</li></ul>" +
      "<h3>Explícito o inferido</h3><ul>" +
      "<li><b>La revista lo declara</b>: su texto de enfoque y alcance nombra la investigación desde la práctica. La ficha cita las palabras.</li>" +
      "<li><b>Inferido</b>: la revista no lo nombra, pero publica artículos de este tipo. Es una lectura nuestra, no una política de la revista.</li></ul>" +
      "<h3>Cómo entra la teoría</h3><table>" +
      LETRAS.map(function (l) {
        return '<tr><td><span class="letra t' + l + '">' + ver(l) + "</span></td><td>" + esc(D.teoria[l]) + "</td><td><b>" + c[l] + "</b></td></tr>";
      }).join("") + "</table>" +
      "<h3>Qué se leyó</h3><ul>" +
      "<li>De los " + D.articulos.length + " artículos, " + completos.length + " se leyeron completos: " +
      completos.map(function (a) { return esc(a.autores.split(",")[0]) + " (" + a.anio + ")"; }).join(", ") + ".</li>" +
      "<li>" + D.articulos.filter(function (a) { return a.lectura === "T"; }).length + " son ensayos visuales de la revista ARS que no tienen resumen. Están porque los firma el artista y la revista los publica en una sección propia, pero no se pudo clasificar cómo entra la teoría: llevan un signo de interrogación.</li>" +
      "<li>" + D.articulos.filter(function (a) { return a.lectura === "P"; }).length + " se leyeron en el PDF de forma parcial: resumen, pasajes de método y cierre. De ellos se anotó el método que declaran, los autores y conceptos que más citan, la extensión y una observación. La extensión y los autores citados salen de un conteo automático sobre el PDF y son aproximados; en los textos bilingües se contó la mitad.</li>" +
      "<li>El resto se clasificó leyendo solo el resumen, con una lectura automatizada. La letra de cada artículo es una primera aproximación: conviene abrirlo antes de usarlo como ejemplo.</li>" +
      "<li>La indexación se tomó de la lista oficial de Scopus (noviembre de 2026) y de Clarivate (14 de diciembre de 2026).</li>" +
      "<li>El bloque «Qué dice la revista de sí misma» de cada ficha se tomó de las páginas de la propia revista (enfoque y alcance, normas de envío) y de Scimago, el 14 de diciembre de 2026, con lectura automatizada. Donde una página no se dejó leer, la ficha lo dice como «sin verificar». Las normas cambian: antes de enviar un texto hay que abrir la página de la revista.</li>" +
      "<li>Las cifras «en la muestra» de las fichas vienen de un muestreo anterior de unos diez artículos por revista.</li></ul>" +
      "</div>";
    cont.innerHTML = h;
  }

  function ruta() {
    var h = location.hash.replace(/^#/, "") || "revistas";
    var vista = h.split("/")[0];
    if (vista === "revista") vistaRevista(h.split("/")[1]);
    else if (vista === "articulos") vistaArticulos();
    else if (vista === "como-leer") vistaComoLeer();
    else { vista = "revistas"; vistaRevistas(); }
    document.querySelectorAll("nav a").forEach(function (a) {
      a.classList.toggle("activa", a.dataset.vista === (vista === "revista" ? "revistas" : vista));
    });
  }
  window.addEventListener("hashchange", function () { ruta(); if (location.hash.indexOf("#revista/") !== 0) window.scrollTo(0, 0); });
  ruta();
})();
