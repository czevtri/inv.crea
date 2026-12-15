(function () {
  "use strict";
  var D = window.DATOS;
  var cont = document.getElementById("contenido");
  document.getElementById("fecha").textContent = D.fecha;

  var porId = {};
  D.revistas.forEach(function (r) { porId[r.id] = r; });

  var LETRAS = ["A", "B", "C", "D", "E", "N"];
  function ver(l) { return l === "N" ? "?" : l; }

  // Los dos usos de la teoría, dichos en simple. Agrupa las letras; no es otra clasificación.
  var USO = { A: "hacer", B: "hacer", C: "marco", D: "metodo", E: "sin" };
  var USOS = {
    hacer: ["La teoría opera en el hacer", "Una idea decidió algo del proceso, o el concepto salió del trabajo mismo (letras A y B)."],
    marco: ["La teoría es un marco aplicado", "Los conceptos llegan después, para leer o explicar una obra ya hecha (letra C)."],
    metodo: ["Método prestado de otra disciplina", "Usa procedimientos de la etnografía, la ingeniería u otro campo; la teoría no es el centro (letra D)."],
    sin: ["Sin teoría explícita", "Cuenta el proceso o el proyecto sin nombrar conceptos (letra E)."]
  };
  var USO_DETALLE = { A: "una idea orienta decisiones del proceso", B: "el concepto o el método sale de la práctica" };

  // Estado de los filtros (se conserva al cambiar de vista)
  var fr = { indice: null, acceso: null, recibe: null, idioma: null, area: null };
  var fa = { uso: null, teoria: [], acceso: null, idioma: null, extra: null };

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

  // Quita de los textos las frases que hablan de cómo se leyó o verificó: quedan en los datos, no en la vista.
  var PROCESO = /PDF en la carpeta|se sostiene|Cambio de [A-EN] a [A-EN]|No le[ií]|[Ss]in resumen|Solo visto|Abrir antes|completar|[Ss]olo revis|[Ff]altan? |^Probable$|revisar|Solo pude leer|No queda claro|El resumen no dice|confianza media|la E |no la cambio|[Ss]e revisaron|no se pudo clasificar|probados|con reparo|^Vol\b|lo leído|muestreo|en la muestra|sin verificar|no se dej|^En la muestra|no una muestra/;
  function limpia(t) {
    if (!t) return "";
    t = t.replace(/\s*\((?:según|consultad)[^)]*\)/g, "").replace(/,? según Scimago/g, "");
    return t.split(/(?<=[.:])\s+(?=[A-ZÁÉÍÓÚÑ«¿])/).filter(function (x) { return !PROCESO.test(x); }).join(" ").replace(/[:;,]\s*$/, ".");
  }

  function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

  function bloquePdf(a) {
    var p = a.pdf;
    if (!p) return "";
    var ext = (p.paginas ? p.paginas + " páginas, " : "") + "unas " + miles(p.palabras) + " palabras";
    var nota = limpia(p.nota), ref = limpia(p.referentes);
    return '<dl class="pdf">' +
      "<dt>Método que declara</dt><dd>" + esc(p.metodo) + "</dd>" +
      (ref ? "<dt>Autores y conceptos que cita</dt><dd>" + esc(ref) + "</dd>" : "") +
      "<dt>Extensión</dt><dd>" + ext + "</dd>" +
      (nota ? "<dt>Para el taller</dt><dd>" + esc(nota) + "</dd>" : "") + "</dl>";
  }

  function resumenExtension(arts) {
    var w = arts.filter(function (a) { return a.pdf; }).map(function (a) { return a.pdf.palabras; }).sort(function (x, y) { return x - y; });
    if (w.length < 3) return "";
    var med = w.length % 2 ? w[(w.length - 1) / 2] : Math.round((w[w.length / 2 - 1] + w[w.length / 2]) / 200) * 100;
    return '<p class="bajada">Extensión de ' + w.length + " de estos artículos: entre " + miles(w[0]) + " y " + miles(w[w.length - 1]) +
      " palabras, con la mitad por debajo de " + miles(med) + ".</p>";
  }

  function itemArticulo(a, conRevista) {
    var enlace = /^https:\/\/doi\.org\//.test(a.enlace) ? "Abrir por DOI" : "Abrir en la revista";
    var h = '<li class="articulo"><div class="letra t' + a.teoria + '" title="' + esc(D.teoria[a.teoria]) + '">' + ver(a.teoria) + "</div><div>" +
      "<h3>" + esc(a.titulo) + "</h3>" +
      '<p class="meta">' + (a.autores ? esc(a.autores) + " (" + a.anio + ")" : a.anio) +
      (conRevista ? " · <a href=\"#revista/" + a.revista + "\">" + esc(porId[a.revista].corto) + "</a>" : "") +
      " · " + esc(a.medio) + "</p>" +
      (USO[a.teoria] ? '<p class="uso uso-' + USO[a.teoria] + '">' + USOS[USO[a.teoria]][0] +
        (USO_DETALLE[a.teoria] ? ": " + USO_DETALLE[a.teoria] : "") + "</p>" : "") +
      "<p class=\"que\">" + esc(a.que_hace) + "</p>" +
      (a.idea ? '<div class="idea"><p><b>' + (a.teoria === "A" ? "La idea que decidió algo" : "La idea que salió del hacer") + ":</b> " + esc(a.idea) + "</p>" +
        "<p><b>" + (a.teoria === "A" ? "Qué decidió" : "De dónde salió") + ":</b> " + esc(a.idea_efecto) + "</p></div>" : "") +
      (a.resumen ? "<p class=\"resumen\">" + esc(a.resumen) + "</p>" : "") +
      (limpia(a.observaciones) ? '<p class="obs">Nota: ' + esc(limpia(a.observaciones)) + "</p>" : "") +
      bloquePdf(a) +
      (a.secciones ? '<div class="secciones"><b>Cómo está armado el artículo</b><ol>' +
        a.secciones.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol><p>" + esc(a.secciones_nota) + "</p></div>" : "") +
      '<div class="marcas">' +
      '<span class="marca m-neutra">' + ver(a.teoria) + ". " + esc(D.teoria[a.teoria]) + "</span>" +
      '<span class="marca ' + (a.acceso === "A" ? "m-abierta" : "m-pago") + '">' + (a.acceso === "A" ? "Abierto" : "De pago") + "</span>" +
      '<span class="marca m-neutra">' + esc(a.idioma) + "</span>" +
      (a.pdf_url ? '<a class="leer-pdf" href="' + esc(a.pdf_url) + '" target="_blank" rel="noopener">Leer PDF</a>' : "") +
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
        (r.ficha.alcance ? '<p class="alcance-tarjeta">' + esc(r.ficha.alcance) + "</p>" : "") +
        "<div>" + esc(r.especialidad) + " · " + esc(r.idiomas) + "</div>" +
        '<div class="abajo"><span><b>' + r.ejemplos + "</b> " + (r.ejemplos === 1 ? "ejemplo" : "ejemplos") + "</span><span>Ver ficha →</span></div></a>";
    });
    h += "</div>";
    if (!lista.length) h += '<p class="vacio">Ninguna revista cumple todos los filtros.</p>';
    cont.innerHTML = h;
    conectarChips(fr, vistaRevistas);
  }

  // ---------- Ficha ampliada (datos de la página de la revista) ----------
  function fila(nombre, valor) {
    return valor ? "<tr><th>" + nombre + "</th><td>" + esc(valor) + "</td></tr>" : "";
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
      fila("ISSN", limpia(f.issn)) +
      "<tr><th>Cuartil en Scimago</th><td>" + (f.scimago
        ? esc(f.scimago.cuartil) + ". SJR " + esc(f.scimago.sjr) + ". Cobertura " + esc(f.scimago.cobertura) +
          ' (<a href="' + esc(f.scimago.url) + '" target="_blank" rel="noopener">Scimago</a>)'
        : "No aplica: Scimago solo lista revistas de Scopus") + "</td></tr>" +
      "</table>";
    h += '<p class="fuentes">Páginas de la revista: ' +
      f.fuentes.map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + "</a>"; }).join(" · ") + "</p></section>";
    return h;
  }

  var PRACTICO = [["espanol", "¿Recibe español?"], ["cobra", "¿Cobra por publicar?"], ["indices", "Índices"], ["formatos", "Formatos que recibe"], ["plazo", "Tiempo de respuesta"]];
  function claseDato(k, v) {
    if (v === "Sin dato" || v === "No lo indica") return "d-nd";
    if (k === "espanol") return /^Sí/.test(v) ? "d-bien" : "d-mal";
    if (k === "cobra") return /^No cobra/.test(v) ? "d-bien" : "d-mal";
    return "";
  }
  function cajaPractica(r) {
    var p = r.ficha.practico;
    return '<section class="practico"><h3>Datos prácticos para enviar</h3><dl>' + PRACTICO.map(function (x) {
      return "<div><dt>" + x[1] + '</dt><dd class="' + claseDato(x[0], p[x[0]]) + '">' + esc(p[x[0]]) + "</dd></div>";
    }).join("") + "</dl></section>";
  }

  // ---------- Vista: datos prácticos ----------
  function vistaPractico() {
    var h = "<h2>¿Dónde puedo enviar?</h2>" +
      '<p class="bajada">Lo que conviene saber antes de elegir revista. «No lo indica» quiere decir que la página de la revista no lo dice; «Sin dato», que no hay información disponible.</p>' +
      '<div class="tabla-ancha"><table class="tabla-practico"><thead><tr><th>Revista</th>' +
      PRACTICO.map(function (x) { return "<th>" + x[1] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      D.revistas.map(function (r) {
        var p = r.ficha.practico;
        return '<tr><th><a href="#revista/' + r.id + '">' + esc(r.nombre) + "</a></th>" + PRACTICO.map(function (x) {
          return '<td class="' + claseDato(x[0], p[x[0]]) + '">' + esc(p[x[0]]) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
    cont.innerHTML = h;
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
      (inferido ? "Inferido por lo que publica; la revista no lo nombra así" : "Sí, la revista lo declara") + "</b></p><p>" + esc(limpia(r.evidencia)) + "</p></div>" +
      '<div class="caja"><small>Indexación</small><p>' + esc(limpia(r.indice_detalle)) + "</p></div>" +
      '<div class="caja"><small>Acceso e idiomas</small><p>' + esc(r.acceso_detalle) + "</p><p>" + esc(r.idiomas) + "</p></div>" +
      (limpia(r.observaciones) ? '<div class="caja"><small>Reparo</small><p>' + esc(limpia(r.observaciones)) + "</p></div>" : "") +
      "</div>" + cajaPractica(r) + fichaAmpliada(r) +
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
      return (!fa.uso || USO[a.teoria] === fa.uso) &&
        (!fa.extra || (fa.extra === "idea" ? !!a.idea : !!a.secciones)) &&
        (!fa.teoria.length || fa.teoria.indexOf(a.teoria) >= 0) &&
        (!fa.acceso || a.acceso === fa.acceso) &&
        (!fa.idioma || a.idioma.split("/").indexOf(fa.idioma) >= 0);
    });
    var h = "<h2>¿Qué artículos reciben?</h2>" +
      '<p class="bajada">Artículos en los que los autores parten de su propia obra, oficio o proyecto. Cada tarjeta dice si la teoría opera en el hacer o si es un marco aplicado a lo ya hecho. Para el taller, los mejores ejemplos son los primeros. Los que dicen «Leer PDF» están en la <a href="' + esc(D.carpeta_pdf) + '" target="_blank" rel="noopener">carpeta de PDF del taller</a>.</p>' +
      '<div class="filtros">' +
      chips("Uso de la teoría", fa, "uso", Object.keys(USOS).map(function (k) { return [k, USOS[k][0]]; })) +
      chips("Mostrar solo", fa, "extra", [["idea", "Con la idea que decidió algo"], ["secciones", "Con sus secciones en orden"]]) +
      chips("Detalle por letra", fa, "teoria", LETRAS.map(function (l) { return [l, ver(l) + ". " + D.teoria[l]]; }), true) +
      chips("Acceso", fa, "acceso", [["A", "Abierto"], ["P", "De pago"]]) +
      chips("Idioma del artículo", fa, "idioma", [["ES", "Español"], ["EN", "Inglés"], ["PT", "Portugués"]]) +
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
        var h = "<h2>Cómo leer estos datos</h2><div class=\"prosa\">" +
      "<h3>Qué entra</h3><ul>" +
      "<li>Una revista entra si está en Scopus o en Web of Science y si en ella encontramos artículos de práctica propia.</li>" +
      "<li>Un artículo entra si los autores parten de su propia obra, oficio o proyecto. La docencia propia también cuenta y se anota.</li>" +
      "<li>No se rellenó: donde una revista tiene pocos ejemplos, es porque se revisó poco o porque publica poco de este tipo. La ficha de cada revista lo dice.</li></ul>" +
      "<h3>Explícito o inferido</h3><ul>" +
      "<li><b>La revista lo declara</b>: su texto de enfoque y alcance nombra la investigación desde la práctica. La ficha cita las palabras.</li>" +
      "<li><b>Inferido</b>: la revista no lo nombra, pero publica artículos de este tipo. Es una lectura nuestra, no una política de la revista.</li></ul>" +
      "<h3>Dos usos de la teoría</h3><table>" +
      Object.keys(USOS).map(function (k) {
        var n = D.articulos.filter(function (a) { return USO[a.teoria] === k; }).length;
        return '<tr><td><span class="uso uso-' + k + '">' + USOS[k][0] + "</span></td><td>" + USOS[k][1] + "</td><td><b>" + n + "</b></td></tr>";
      }).join("") + "</table>" +
      "<p>El artículo de investigación-creación necesita el primer uso. En esos artículos, donde el texto lo permite, la tarjeta dice cuál fue la idea y qué decidió, o de qué trabajo salió.</p>" +
      "<h3>Detalle por letra</h3><table>" +
      LETRAS.map(function (l) {
        return '<tr><td><span class="letra t' + l + '">' + ver(l) + "</span></td><td>" + esc(D.teoria[l]) + "</td><td><b>" + c[l] + "</b></td></tr>";
      }).join("") + "</table>" +
      "<p>La letra de cada artículo es una primera aproximación: conviene abrirlo antes de usarlo como ejemplo.</p>" +
      "</div>";
    cont.innerHTML = h;
  }

  function ruta() {
    var h = location.hash.replace(/^#/, "") || "revistas";
    var vista = h.split("/")[0];
    if (vista === "revista") vistaRevista(h.split("/")[1]);
    else if (vista === "articulos") vistaArticulos();
    else if (vista === "practico") vistaPractico();
    else if (vista === "como-leer") vistaComoLeer();
    else { vista = "revistas"; vistaRevistas(); }
    document.querySelectorAll("nav a").forEach(function (a) {
      a.classList.toggle("activa", a.dataset.vista === (vista === "revista" ? "revistas" : vista));
    });
  }
  window.addEventListener("hashchange", function () { ruta(); if (location.hash.indexOf("#revista/") !== 0) window.scrollTo(0, 0); });
  ruta();
})();
