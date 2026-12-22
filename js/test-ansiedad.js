/* Psicología Gijón · Test de ansiedad GAD-7 (página /test-de-ansiedad/)
   Todo ocurre en el navegador: las respuestas no se envían a ningún sitio ni se guardan.
   Puntuación y rangos según Spitzer et al. (2006): 0-4 mínima · 5-9 leve · 10-14 moderada · 15-21 grave.
   Para cambiar los textos de cada nivel, edita NIVELES. Los avisos fijos (no diagnóstico, 024/112)
   están en el HTML de la página, dentro de #resultado. */
(function () {
  'use strict';

  var NUM_PREGUNTAS = 7;
  var PUNTOS_MAX = 21;

  // urgente: true = a partir de 10 puntos se recomienda una valoración profesional (aviso destacado)
  var NIVELES = [
    {
      clave: 'minima', min: 0, max: 4, nombre: 'Ansiedad mínima', urgente: false,
      texto: 'Tus respuestas reflejan pocos síntomas de ansiedad en las últimas dos semanas. Sentir nervios o preocupación de vez en cuando es normal y forma parte de la vida; no suele ser un problema mientras no te impida llevar tu día a día.',
      recomendaciones: [
        'Sigue cuidando lo básico: el descanso, la alimentación, el movimiento y el tiempo para lo que te gusta.',
        'Si notas tensión en momentos concretos, practicar unos minutos de respiración lenta puede ayudarte a bajarla.',
        'Si aun así hay algo que te preocupa o te hace sufrir, merece atención: puedes consultarlo con un profesional cuando lo necesites.'
      ]
    },
    {
      clave: 'leve', min: 5, max: 9, nombre: 'Ansiedad leve', urgente: false,
      texto: 'Tus respuestas reflejan algunos síntomas de ansiedad en las últimas dos semanas. Es algo que puede ocurrir en épocas de más carga o de cambios. Conviene prestarle atención y cuidarte para que no vaya a más.',
      recomendaciones: [
        'Fíjate en qué situaciones aparece la tensión y en qué te ayuda a aliviarla.',
        'Reserva cada día unos minutos para respirar con calma o relajarte, y cuida el sueño y la actividad física.',
        'Vuelve a hacer el test dentro de unas semanas. Si los síntomas se mantienen, aumentan o te cuesta seguir tu rutina, consúltalo con un profesional.'
      ]
    },
    {
      clave: 'moderada', min: 10, max: 14, nombre: 'Ansiedad moderada', urgente: true,
      texto: 'Tus respuestas reflejan síntomas de ansiedad que probablemente se están notando en tu día a día. No significa necesariamente que tengas un trastorno, pero sí que merece la pena que lo valore un profesional para entender qué te pasa y cómo ayudarte.',
      recomendaciones: [
        'Pide una valoración con un psicólogo o coméntalo con tu médico de atención primaria.',
        'Mientras tanto, la respiración lenta y la relajación pueden aliviar la tensión del momento, aunque no sustituyen a la ayuda profesional.',
        'Comparte cómo te sientes con alguien de confianza: no tienes por qué llevarlo en soledad.'
      ]
    },
    {
      clave: 'grave', min: 15, max: 21, nombre: 'Ansiedad grave', urgente: true,
      texto: 'Tus respuestas reflejan síntomas de ansiedad intensos en las últimas dos semanas, y sabemos que vivir así puede resultar agotador. No tienes por qué afrontarlo en soledad: un profesional puede ayudarte a entender lo que te ocurre y a buscar la mejor forma de aliviarlo.',
      recomendaciones: [
        'Pide una valoración profesional lo antes posible, con un psicólogo o con tu médico de atención primaria.',
        'Apóyate en personas de confianza y cuéntales cómo te sientes.',
        'En los momentos de más tensión, la respiración lenta puede ayudarte a recuperar algo de calma mientras consigues ayuda.'
      ]
    }
  ];

  /* ---------- Lógica pura (sin DOM): se puede probar con Node ---------- */
  function nivelPorPuntuacion(total) {
    for (var i = 0; i < NIVELES.length; i++) {
      if (total >= NIVELES[i].min && total <= NIVELES[i].max) return NIVELES[i];
    }
    return null;
  }

  // respuestas: lista de 7 valores (0-3, número o texto); null, '' o un valor no válido = sin responder.
  // Devuelve { completo, pendientes (números de pregunta, desde 1), total, nivel }.
  function evaluar(respuestas) {
    var pendientes = [];
    var total = 0;
    for (var i = 0; i < NUM_PREGUNTAS; i++) {
      var v = respuestas ? respuestas[i] : null;
      var n = (v === null || v === undefined || v === '') ? NaN : Number(v);
      if (n === 0 || n === 1 || n === 2 || n === 3) total += n;
      else pendientes.push(i + 1);
    }
    var completo = pendientes.length === 0;
    return {
      completo: completo,
      pendientes: pendientes,
      total: completo ? total : null,
      nivel: completo ? nivelPorPuntuacion(total) : null
    };
  }

  var GAD7 = {
    NUM_PREGUNTAS: NUM_PREGUNTAS,
    PUNTOS_MAX: PUNTOS_MAX,
    NIVELES: NIVELES,
    nivelPorPuntuacion: nivelPorPuntuacion,
    evaluar: evaluar
  };
  if (typeof module === 'object' && module.exports) module.exports = GAD7;
  if (typeof document === 'undefined') return;

  /* ---------- Interfaz ---------- */
  var form = document.getElementById('test-gad7');
  if (!form) return;

  var seccion = document.getElementById('test');
  var tituloTest = document.getElementById('test-titulo');
  var preguntas = form.querySelectorAll('.test-q');
  var boton = form.querySelector('.test-submit');
  var progresoTexto = document.getElementById('test-progreso-texto');
  var progresoBarra = document.getElementById('test-progreso-barra');
  var aviso = document.getElementById('test-aviso');
  var panel = document.getElementById('resultado');
  var campo = function (nombre) { return panel.querySelector('[data-campo="' + nombre + '"]'); };
  var ayuda = campo('ayuda');
  var crisis = campo('crisis');
  var acciones = campo('acciones');
  var escala = panel.querySelectorAll('.test-scale li');

  boton.disabled = false; // sin JavaScript queda desactivado, así el formulario no se puede enviar

  var leerRespuestas = function () {
    var r = [];
    for (var i = 1; i <= NUM_PREGUNTAS; i++) {
      var marcada = form.querySelector('input[name="p' + i + '"]:checked');
      r.push(marcada ? marcada.value : null);
    }
    return r;
  };

  var actualizarProgreso = function () {
    var respondidas = NUM_PREGUNTAS - evaluar(leerRespuestas()).pendientes.length;
    progresoTexto.textContent = respondidas + ' de ' + NUM_PREGUNTAS + ' respondidas';
    progresoBarra.style.width = Math.round(respondidas / NUM_PREGUNTAS * 100) + '%';
  };

  var marcarPendientes = function (pendientes) {
    for (var i = 0; i < preguntas.length; i++) {
      var falta = pendientes.indexOf(i + 1) !== -1;
      preguntas[i].classList.toggle('is-missing', falta);
      preguntas[i].querySelector('.test-q-error').hidden = !falta;
    }
  };

  var textoAviso = function (pendientes) {
    var n = pendientes.length;
    if (n === NUM_PREGUNTAS) return 'Te faltan las ' + n + ' preguntas por responder. Empieza por la primera.';
    var lista = pendientes.length === 1
      ? 'la ' + pendientes[0]
      : 'la ' + pendientes.slice(0, -1).join(', la ') + ' y la ' + pendientes[pendientes.length - 1];
    return (n === 1 ? 'Te falta 1 pregunta por responder' : 'Te faltan ' + n + ' preguntas por responder') +
      ' (' + lista + '). Las hemos marcado para que las encuentres fácilmente.';
  };

  var pintarResultado = function (res) {
    var nivel = res.nivel;
    campo('puntos').textContent = res.total;
    campo('nivel').textContent = nivel.nombre;
    campo('texto').textContent = nivel.texto;

    var lista = campo('recomendaciones');
    lista.textContent = '';
    nivel.recomendaciones.forEach(function (t) {
      var li = document.createElement('li');
      li.textContent = t;
      lista.appendChild(li);
    });

    for (var i = 0; i < escala.length; i++) {
      var actual = escala[i].getAttribute('data-nivel') === nivel.clave;
      escala[i].classList.toggle('is-current', actual);
      if (actual) escala[i].setAttribute('aria-current', 'true');
      else escala[i].removeAttribute('aria-current');
    }

    // Moderada y grave: recomendación de valoración y aviso de crisis destacados, justo tras el texto del nivel
    panel.classList.toggle('is-urgente', nivel.urgente);
    ayuda.hidden = !nivel.urgente;
    if (nivel.urgente) ayuda.parentNode.insertBefore(crisis, ayuda.nextSibling);
    else acciones.parentNode.insertBefore(crisis, acciones.nextSibling);
  };

  form.addEventListener('change', function (e) {
    if (!e.target.matches('input[type="radio"]')) return;
    actualizarProgreso();
    var res = evaluar(leerRespuestas());
    var q = e.target.closest('.test-q');
    if (q && q.classList.contains('is-missing')) {
      q.classList.remove('is-missing');
      q.querySelector('.test-q-error').hidden = true;
      aviso.textContent = res.completo ? '' : textoAviso(res.pendientes.filter(function (n) {
        return preguntas[n - 1].classList.contains('is-missing');
      }));
    }
    // Si el resultado ya está a la vista, se actualiza sin mover el foco (nunca queda un resultado desfasado)
    if (!panel.hidden && res.completo) pintarResultado(res);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault(); // nunca se envía: el cálculo se hace aquí mismo
    var res = evaluar(leerRespuestas());
    marcarPendientes(res.pendientes);

    if (!res.completo) {
      aviso.textContent = textoAviso(res.pendientes);
      var primera = preguntas[res.pendientes[0] - 1];
      primera.scrollIntoView({ block: 'center' });
      primera.querySelector('input').focus({ preventScroll: true });
      return;
    }

    aviso.textContent = '';
    pintarResultado(res);
    panel.hidden = false;
    panel.scrollIntoView({ block: 'start' });
    panel.focus({ preventScroll: true });
  });

  panel.addEventListener('click', function (e) {
    if (!e.target.closest('[data-test-repetir]')) return;
    form.reset();
    marcarPendientes([]);
    aviso.textContent = '';
    panel.hidden = true;
    actualizarProgreso();
    seccion.scrollIntoView({ block: 'start' });
    tituloTest.focus({ preventScroll: true });
  });

  actualizarProgreso(); // por si el navegador ha restaurado respuestas al volver a la página
})();
