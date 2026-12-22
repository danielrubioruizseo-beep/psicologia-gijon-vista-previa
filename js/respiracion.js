/* Psicología Gijón · Ejercicio de respiración guiada (/ejercicio-de-respiracion/)
   Sin dependencias. Sin sonido, sin cookies y sin almacenamiento: todo ocurre en el navegador.

   Cómo mide el tiempo
   - El ritmo se calcula siempre a partir de marcas de tiempo (performance.now()), nunca contando ticks:
     en cada actualización se mira cuánto tiempo ha pasado desde que empezó y se deduce la fase y la
     cuenta atrás. Aunque el navegador retrase un temporizador, el ritmo no deriva.
   - El círculo se mueve con una transición CSS cuya duración es el tiempo que le queda a la fase.
   - Pausar guarda el tiempo transcurrido; reanudar sigue exactamente desde ese punto.
   - Si la pestaña se oculta (otra pestaña, pantalla bloqueada…), el ejercicio se pausa solo.
   - Mientras está en marcha, pide al navegador que no apague la pantalla (Wake Lock), si lo permite.

   Cuándo termina
   - La sesión dura un número entero de respiraciones completas (ciclos): el más cercano a los minutos
     elegidos, con un mínimo de 1. Así siempre acaba al final de una exhalación (o de la pausa final en
     la respiración cuadrada) y la cuenta atrás llega a 0:00 justo en ese momento. La duración real se
     ve antes de empezar. Ejemplos con 3 minutos: Calma 18 ciclos = 3:00 · Cuadrada 11 = 2:56 · 4-7-8 9 = 2:51.

   Para cambiar ritmos o textos: FASES y PATRONES. Los valores de los radios del HTML deben coincidir con
   las claves de PATRONES (name="resp-patron") y con minutos (name="resp-duracion").
   Las funciones puras se exportan para probarlas con Node: require('./js/respiracion.js'). */
(function () {
  'use strict';

  var ESCALA_MIN = 0.55; // tamaño del círculo con los pulmones «vacíos» (1 = lleno). Igual que en el CSS de la página

  // escala: tamaño al terminar la fase; null = se queda como estaba (mantener el aire)
  var FASES = {
    inhala: { texto: 'Inhala', pista: 'Por la nariz, sin prisa', escala: 1 },
    manten: { texto: 'Mantén', pista: 'Sin apretar, con el cuerpo suelto', escala: null },
    exhala: { texto: 'Exhala', pista: 'Suelta el aire despacio', escala: ESCALA_MIN }
  };

  var PATRONES = {
    calma: {
      nombre: 'Calma (4-6)',
      fases: [['inhala', 4], ['exhala', 6]],
      descripcion: 'Inhala 4 segundos y exhala 6. Es el más sencillo: ideal para empezar y para cualquier momento.'
    },
    cuadrada: {
      nombre: 'Cuadrada (4-4-4-4)',
      fases: [['inhala', 4], ['manten', 4], ['exhala', 4], ['manten', 4]],
      descripcion: 'Inhala 4 segundos, mantén 4, exhala 4 y mantén 4. Contar los cuatro tiempos ayuda a centrar la atención.'
    },
    '478': {
      nombre: '4-7-8',
      fases: [['inhala', 4], ['manten', 7], ['exhala', 8]],
      descripcion: 'Inhala 4 segundos, mantén 7 y exhala 8. Es el más lento. Si retener el aire te resulta incómodo, usa el patrón Calma.'
    }
  };

  /* ---------- Funciones puras (sin DOM) ---------- */

  // Devuelve el patrón listo para usar: fases en ms, tamaño del círculo al empezar y al acabar cada fase
  function prepararPatron(clave) {
    var p = PATRONES[clave];
    if (!p) throw new Error('Patrón desconocido: ' + clave);
    var fases = p.fases.map(function (f) { return { tipo: f[0], ms: f[1] * 1000 }; });
    var n = fases.length;
    // Dos vueltas: una fase «mantén» hereda el tamaño de la anterior, aunque esté al final del ciclo
    for (var vuelta = 0; vuelta < 2; vuelta++) {
      for (var i = 0; i < n; i++) {
        var propia = FASES[fases[i].tipo].escala;
        var previa = fases[(i + n - 1) % n].escalaFinal;
        fases[i].escalaFinal = propia !== null ? propia : (previa !== undefined ? previa : ESCALA_MIN);
      }
    }
    fases.forEach(function (f, i) { f.escalaInicio = fases[(i + n - 1) % n].escalaFinal; });
    var cicloMs = fases.reduce(function (s, f) { return s + f.ms; }, 0);
    return { clave: clave, nombre: p.nombre, fases: fases, cicloMs: cicloMs };
  }

  // Número entero de ciclos más cercano a los minutos elegidos (mínimo 1) y duración total exacta
  function planSesion(patron, minutos) {
    var ciclos = Math.max(1, Math.round(minutos * 60000 / patron.cicloMs));
    return { ciclos: ciclos, totalMs: ciclos * patron.cicloMs };
  }

  // Estado del ejercicio cuando han pasado t ms desde el inicio (sin contar las pausas)
  function estadoEn(patron, plan, t) {
    t = Math.max(0, t);
    if (t >= plan.totalMs) {
      return { terminado: true, msRestantesTotal: 0, segundosRestantesTotal: 0 };
    }
    var n = patron.fases.length;
    var ciclo = Math.floor(t / patron.cicloMs);
    var dentro = t - ciclo * patron.cicloMs;
    var inicio = 0;
    var i = 0;
    while (i < n - 1 && dentro >= inicio + patron.fases[i].ms) {
      inicio += patron.fases[i].ms;
      i++;
    }
    var f = patron.fases[i];
    var msEnFase = Math.min(Math.max(0, dentro - inicio), f.ms);
    var msRestantesFase = f.ms - msEnFase;
    return {
      terminado: false,
      ciclo: ciclo,                    // 0, 1, 2…
      indice: i,                       // posición de la fase dentro del ciclo
      numero: ciclo * n + i,           // identificador único de la fase en la sesión
      tipo: f.tipo,                    // 'inhala' | 'manten' | 'exhala'
      fase: f,
      segundosFase: f.ms / 1000,
      msEnFase: msEnFase,
      msRestantesFase: msRestantesFase,
      segundosRestantesFase: Math.max(1, Math.ceil(msRestantesFase / 1000)), // 4, 3, 2, 1
      msRestantesTotal: plan.totalMs - t,
      segundosRestantesTotal: Math.ceil((plan.totalMs - t) / 1000)
    };
  }

  // Todas las fases y el total duran segundos enteros: lo siguiente que cambia en pantalla ocurre en el próximo segundo
  function retrasoHastaSiguienteSegundo(t) {
    var resto = t % 1000;
    return resto < 0 ? 1000 : 1000 - resto;
  }

  function formatoTiempo(segundos) {
    segundos = Math.max(0, Math.round(segundos));
    var s = segundos % 60;
    return Math.floor(segundos / 60) + ':' + (s < 10 ? '0' : '') + s;
  }

  // Cronómetro con pausa basado en marcas de tiempo. ahora() devuelve milisegundos (performance.now en el navegador)
  function crearCronometro(ahora) {
    var acumulado = 0;
    var desde = null;
    return {
      iniciar: function () { acumulado = 0; desde = ahora(); },
      pausar: function () { if (desde !== null) { acumulado += ahora() - desde; desde = null; } },
      reanudar: function () { if (desde === null) desde = ahora(); },
      transcurrido: function () { return acumulado + (desde !== null ? ahora() - desde : 0); },
      enMarcha: function () { return desde !== null; }
    };
  }

  var api = {
    ESCALA_MIN: ESCALA_MIN,
    FASES: FASES,
    PATRONES: PATRONES,
    prepararPatron: prepararPatron,
    planSesion: planSesion,
    estadoEn: estadoEn,
    retrasoHastaSiguienteSegundo: retrasoHastaSiguienteSegundo,
    formatoTiempo: formatoTiempo,
    crearCronometro: crearCronometro
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  /* ---------- Interfaz ---------- */
  var raiz = document.querySelector('[data-respiracion]');
  if (!raiz) return;

  var $ = function (selector) { return raiz.querySelector(selector); };
  var escena = $('.resp-escena');
  var circulo = $('.resp-circulo');
  var textoFase = $('.resp-fase');
  var cuenta = $('.resp-cuenta');
  var barra = $('.resp-barra span');
  var pista = $('.resp-pista');
  var anuncio = $('#resp-anuncio');
  var tiempoEtiqueta = $('#resp-tiempo-etiqueta');
  var tiempoValor = $('#resp-tiempo-valor');
  var tiempoExtra = $('#resp-tiempo-extra');
  var btnPrincipal = $('#resp-principal');
  var btnTerminar = $('#resp-terminar');
  var grupos = raiz.querySelectorAll('.resp-ajustes fieldset');
  var notaAjustes = $('#resp-ajustes-nota');
  var descPatron = $('#resp-patron-desc');
  var final = $('#resp-final');
  var finalTitulo = $('#resp-final-titulo');
  var finalTexto = $('#resp-final-texto');

  var ahora = (window.performance && performance.now)
    ? function () { return performance.now(); }
    : function () { return Date.now(); };
  var crono = crearCronometro(ahora);

  var estado = 'inactivo'; // 'inactivo' | 'activo' | 'pausa'
  var patron = null;
  var plan = null;
  var faseMostrada = -1;
  var temporizador = null;
  var bloqueoPantalla = null;

  var plural = function (n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); };
  var marcado = function (nombre) {
    var r = raiz.querySelector('input[name="' + nombre + '"]:checked');
    return r ? r.value : null;
  };
  var leerAjustes = function () {
    var p = prepararPatron(PATRONES[marcado('resp-patron')] ? marcado('resp-patron') : 'calma');
    return { patron: p, plan: planSesion(p, Number(marcado('resp-duracion')) || 3) };
  };
  var anunciar = function (texto) { anuncio.textContent = texto; };
  var ponerEstado = function (nuevo) { estado = nuevo; raiz.setAttribute('data-estado', nuevo); };

  function moverCirculo(escala, ms) {
    circulo.style.transitionDuration = Math.max(0, Math.round(ms)) + 'ms';
    circulo.style.transform = 'scale(' + escala + ')';
  }
  // Deja el círculo quieto en el tamaño que tiene ahora mismo (a mitad de la transición)
  function congelarCirculo() {
    var actual = window.getComputedStyle(circulo).transform;
    circulo.style.transitionDuration = '0ms';
    if (actual && actual !== 'none') circulo.style.transform = actual;
  }

  function mostrarPlan() {
    var a = leerAjustes();
    tiempoEtiqueta.textContent = 'Duración';
    tiempoValor.textContent = formatoTiempo(a.plan.totalMs / 1000);
    tiempoExtra.textContent = '· ' + plural(a.plan.ciclos, 'respiración', 'respiraciones');
  }
  function mostrarReposo(titulo, texto) {
    textoFase.textContent = titulo;
    pista.textContent = texto;
    cuenta.hidden = true;
    escena.removeAttribute('data-fase');
  }
  function bloquearAjustes(bloquear) {
    for (var i = 0; i < grupos.length; i++) grupos[i].disabled = bloquear;
    notaAjustes.hidden = !bloquear;
  }

  function pintar(e, forzar, prefijo) {
    if (forzar || e.numero !== faseMostrada) {
      faseMostrada = e.numero;
      var info = FASES[e.tipo];
      textoFase.textContent = info.texto;
      pista.textContent = info.pista;
      escena.setAttribute('data-fase', e.tipo);
      moverCirculo(e.fase.escalaFinal, e.msRestantesFase);
      // Solo se anuncia el cambio de fase, no cada segundo
      anunciar((prefijo ? prefijo + ' ' : '') + info.texto + ', ' + plural(e.segundosRestantesFase, 'segundo', 'segundos') + '.');
    }
    cuenta.hidden = false;
    cuenta.textContent = e.segundosRestantesFase;
    // Barra de la fase (solo visible con movimiento reducido): avanza a saltos, un tramo por segundo
    barra.style.width = Math.round((e.segundosFase - e.segundosRestantesFase + 1) / e.segundosFase * 100) + '%';
    tiempoEtiqueta.textContent = 'Quedan';
    tiempoValor.textContent = formatoTiempo(e.segundosRestantesTotal);
    tiempoExtra.textContent = '· respiración ' + (e.ciclo + 1) + ' de ' + plan.ciclos;
  }

  function programar() {
    clearTimeout(temporizador);
    temporizador = setTimeout(tick, retrasoHastaSiguienteSegundo(crono.transcurrido()) + 10);
  }
  function tick() {
    temporizador = null;
    if (estado !== 'activo') return;
    var e = estadoEn(patron, plan, crono.transcurrido());
    if (e.terminado) { terminar(false); return; }
    pintar(e, false, '');
    programar();
  }

  // Evita que la pantalla del móvil se apague a mitad del ejercicio (si el navegador lo permite)
  function pantallaEncendida(activar) {
    if (!('wakeLock' in navigator)) return;
    if (activar) {
      if (bloqueoPantalla) return;
      navigator.wakeLock.request('screen').then(function (b) {
        if (estado === 'activo' && !bloqueoPantalla) bloqueoPantalla = b;
        else b.release().catch(function () {});
      }).catch(function () {});
    } else if (bloqueoPantalla) {
      bloqueoPantalla.release().catch(function () {});
      bloqueoPantalla = null;
    }
  }

  function empezar() {
    var a = leerAjustes();
    patron = a.patron;
    plan = a.plan;
    crono.iniciar();
    ponerEstado('activo');
    faseMostrada = -1;
    final.hidden = true;
    bloquearAjustes(true);
    btnPrincipal.textContent = 'Pausar';
    btnTerminar.disabled = false;
    pintar(estadoEn(patron, plan, crono.transcurrido()), true, 'Empezamos.');
    programar();
    pantallaEncendida(true);
  }

  function pausar(porOcultar) {
    crono.pausar();
    clearTimeout(temporizador);
    ponerEstado('pausa');
    congelarCirculo();
    btnPrincipal.textContent = 'Reanudar';
    textoFase.textContent = 'En pausa';
    pista.textContent = porOcultar ? 'Lo paramos al salir de la página. Sigue cuando quieras' : 'Sigue cuando quieras';
    cuenta.hidden = true;
    anunciar('En pausa.');
    pantallaEncendida(false);
  }

  function reanudar() {
    crono.reanudar();
    ponerEstado('activo');
    btnPrincipal.textContent = 'Pausar';
    var e = estadoEn(patron, plan, crono.transcurrido());
    if (e.terminado) { terminar(false); return; }
    pintar(e, true, 'Seguimos.'); // la transición del círculo dura lo que le queda a la fase
    programar();
    pantallaEncendida(true);
  }

  function terminar(manual) {
    clearTimeout(temporizador);
    crono.pausar();
    ponerEstado('inactivo');
    // Si el foco está en «Terminar», se perdería al desactivarlo: lo llevamos al mensaje final
    var moverFoco = manual || document.activeElement === btnTerminar;
    bloquearAjustes(false);
    btnPrincipal.textContent = 'Empezar';
    btnTerminar.disabled = true;
    // Vuelta al reposo en 1,2 s desde donde esté (si estaba exhalando, la transición en curso ya iba a ESCALA_MIN y seguiría a su ritmo)
    congelarCirculo();
    void circulo.offsetWidth; // aplica el tamaño congelado antes de la nueva transición
    moverCirculo(ESCALA_MIN, 1200);
    mostrarReposo('Bien hecho', 'Respira ahora a tu ritmo');
    mostrarPlan();
    finalTexto.textContent = manual
      ? 'Has parado antes de tiempo, y no pasa nada: cada minuto que te dedicas cuenta. Quédate unos segundos respirando a tu ritmo y fíjate en cómo te notas.'
      : 'Has completado las ' + plural(plan.ciclos, 'respiración', 'respiraciones') + '. Antes de volver a lo que estabas haciendo, quédate unos segundos respirando a tu ritmo y fíjate en cómo te notas.';
    final.hidden = false;
    pantallaEncendida(false);
    if (moverFoco) finalTitulo.focus();
    else anunciar('Ejercicio terminado. Bien hecho.');
  }

  btnPrincipal.addEventListener('click', function () {
    if (estado === 'activo') pausar(false);
    else if (estado === 'pausa') reanudar();
    else empezar();
  });
  btnTerminar.addEventListener('click', function () {
    if (estado !== 'inactivo') terminar(true);
  });

  raiz.addEventListener('change', function (e) {
    if (estado !== 'inactivo') return; // los ajustes están bloqueados durante el ejercicio
    if (e.target.name === 'resp-patron') descPatron.textContent = PATRONES[leerAjustes().patron.clave].descripcion;
    if (e.target.name === 'resp-patron' || e.target.name === 'resp-duracion') {
      mostrarPlan();
      mostrarReposo('Cuando quieras', 'Pulsa «Empezar» y sigue el círculo');
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && estado === 'activo') pausar(true);
  });

  // Estado inicial (el navegador puede haber recordado otra selección de los radios al volver atrás)
  circulo.style.transform = 'scale(' + ESCALA_MIN + ')';
  descPatron.textContent = PATRONES[leerAjustes().patron.clave].descripcion;
  mostrarPlan();
  ponerEstado('inactivo');
})();
