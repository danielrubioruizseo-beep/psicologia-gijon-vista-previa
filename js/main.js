/* Psicología Gijón · interacciones de la home (sin dependencias) */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.remove('no-js');

  /* ---------- Cabecera con sombra al hacer scroll ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Menú móvil ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Preparar el formulario #cita desde un enlace ----------
     data-motivo    → selecciona esa opción en #f-motivo (el texto debe coincidir con una <option>)
     data-modalidad → marca esa modalidad ("Presencial en Gijón" u "Online")
     data-origen    → cambia el campo oculto "origen" (si no se indica, vuelve a su valor original) */
  var motivo = document.getElementById('f-motivo');
  // En un input oculto, cambiar .value también cambia su valor por defecto: guardamos el original al cargar
  var origenCampo = motivo && motivo.form.querySelector('input[name="origen"]');
  var origenInicial = origenCampo ? origenCampo.value : '';
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-motivo]');
    if (!link || !motivo) return;
    var value = link.getAttribute('data-motivo');
    for (var i = 0; i < motivo.options.length; i++) {
      if (motivo.options[i].value === value) { motivo.selectedIndex = i; break; }
    }
    var form = motivo.form;
    var modalidad = link.getAttribute('data-modalidad');
    if (modalidad) {
      form.querySelectorAll('input[name="modalidad"]').forEach(function (r) { r.checked = r.value === modalidad; });
    }
    if (origenCampo) origenCampo.value = link.getAttribute('data-origen') || origenInicial;
  });

  /* ---------- Orientador «¿Qué terapia necesito?» (home) ----------
     2-3 preguntas que recomiendan un servicio y dejan el formulario #cita preparado.
     Todo ocurre en el navegador: no se envía ni se guarda nada.
     Para cambiar textos: PREGUNTAS (destino "r:clave" = resultado, "m:valor" = modalidad) y RESULTADOS.
     El "motivo" de cada resultado debe coincidir exactamente con una <option> de #f-motivo. */
  var orientador = document.querySelector('[data-orientador]');
  if (orientador) {
    var PRECIO_INDIVIDUAL = '70 € la sesión, o bono mensual de 240 € (una sesión a la semana)';
    var PREGUNTAS = {
      inicio: { texto: '¿Para quién buscas ayuda?', opciones: [
        ['Para mí', 'adulto'],
        ['Para mi pareja y para mí', 'r:pareja'],
        ['Para mi hijo o hija', 'menor'],
        ['Necesito un informe pericial para un juicio', 'r:forense']
      ] },
      adulto: { texto: '¿Qué te gustaría trabajar?', opciones: [
        ['Ansiedad, estrés o problemas de sueño', 'r:ansiedad'],
        ['Tristeza, duelo o una etapa difícil', 'r:animo'],
        ['Dejar de fumar', 'r:fumar'],
        ['Me interesa la hipnosis clínica', 'r:hipnosis'],
        ['Estudiar mejor o preparar exámenes', 'r:estudio'],
        ['Otra cosa o no lo tengo claro', 'r:otro']
      ] },
      menor: { texto: '¿Qué te preocupa de tu hijo o hija?', opciones: [
        ['Su conducta, sus emociones o sus miedos', 'r:infantil'],
        ['Acoso escolar o problemas con otros niños', 'r:infantil'],
        ['Sueño, alimentación o enuresis', 'r:infantil'],
        ['Le cuesta estudiar u organizarse', 'r:estudioMenor'],
        ['No lo tengo claro', 'r:infantil']
      ] },
      modalidad: { texto: '¿Cómo prefieres las sesiones?', opciones: [
        ['En la consulta, en el centro de Gijón', 'm:Presencial en Gijón'],
        ['Online', 'm:Online'],
        ['Me da igual', 'm:']
      ] }
    };
    // online: true = la web ya confirma la modalidad online para ese servicio
    var RESULTADOS = {
      ansiedad: { titulo: 'Terapia psicológica individual', motivo: 'Terapia individual (adultos)', modalidad: true, online: true,
        texto: 'Trabajaremos la ansiedad, el estrés o el insomnio con un plan a tu medida. Si encaja en tu caso, la hipnosis clínica puede complementar la terapia.',
        precio: PRECIO_INDIVIDUAL, enlace: ['/psicologia-gijon-vista-previa/hipnosis-clinica-gijon/', 'Ver hipnosis clínica'],
        extra: ['Si quieres, antes puedes hacer nuestro ', '/psicologia-gijon-vista-previa/test-de-ansiedad/', 'test de ansiedad orientativo'] },
      animo: { titulo: 'Terapia psicológica individual', motivo: 'Terapia individual (adultos)', modalidad: true, online: true, crisis: true,
        texto: 'Te acompañamos para entender lo que te ocurre y recuperar el equilibrio, a tu ritmo y en un espacio seguro y confidencial.',
        precio: PRECIO_INDIVIDUAL },
      otro: { titulo: 'Una primera sesión para valorar tu caso', motivo: 'Otro / no estoy seguro', modalidad: true, online: true, crisis: true,
        texto: 'Cuéntanos brevemente qué te pasa. En la primera sesión valoramos juntos tu situación y te orientamos sobre el mejor camino.',
        precio: 'Sesión individual: 70 €' },
      pareja: { titulo: 'Terapia de pareja', motivo: 'Terapia de pareja', modalidad: true,
        texto: 'Sesiones conjuntas para mejorar la comunicación, gestionar los conflictos y tomar decisiones sobre vuestra relación.',
        precio: '80 € la sesión', enlace: ['/psicologia-gijon-vista-previa/terapia-de-pareja-gijon/', 'Ver terapia de pareja'] },
      infantil: { titulo: 'Psicología infantil y adolescente', motivo: 'Psicología infantil y adolescente', modalidad: true,
        texto: 'Empezamos valorando la situación con la familia y después trabajamos con tu hijo o hija con técnicas adaptadas a su edad.',
        precio: '70 € la sesión', enlace: ['/psicologia-gijon-vista-previa/psicologo-infantil-gijon/', 'Ver psicología infantil'] },
      estudioMenor: { titulo: 'Curso de técnicas de estudio', motivo: 'Técnicas de estudio', cta: 'Pedir información',
        texto: 'Un curso intensivo de 10 horas para aprender a organizarse, concentrarse y preparar los exámenes.',
        precio: 'Consúltanos el precio', enlace: ['/psicologia-gijon-vista-previa/tecnicas-de-estudio-gijon/', 'Ver el curso'],
        extra: ['Si detrás hay ansiedad o dificultades de aprendizaje, lo valoramos en ', '/psicologia-gijon-vista-previa/psicologo-infantil-gijon/', 'psicología infantil'] },
      estudio: { titulo: 'Curso de técnicas de estudio', motivo: 'Técnicas de estudio', cta: 'Pedir información',
        texto: 'Un curso intensivo de 10 horas, individual o en grupo: organización del tiempo, mapas mentales, memoria, concentración y estrategias de examen.',
        precio: 'Consúltanos el precio', enlace: ['/psicologia-gijon-vista-previa/tecnicas-de-estudio-gijon/', 'Ver el curso'] },
      fumar: { titulo: 'Dejar de fumar con hipnosis', motivo: 'Dejar de fumar con hipnosis', modalidad: true, cta: 'Pedir información',
        texto: 'Un programa que combina preparación, sesiones de hipnosis y prevención de recaídas. Sin promesas mágicas: con un plan.',
        precio: 'Consúltanos el precio', enlace: ['/psicologia-gijon-vista-previa/dejar-de-fumar-hipnosis-gijon/', 'Ver el programa'] },
      hipnosis: { titulo: 'Hipnosis clínica', motivo: 'Hipnosis clínica', modalidad: true, cta: 'Pedir información',
        texto: 'La integramos dentro de la terapia, nunca como un recurso aislado. En la primera sesión valoramos si es adecuada para ti.',
        precio: 'Consúltanos el precio', enlace: ['/psicologia-gijon-vista-previa/hipnosis-clinica-gijon/', 'Ver hipnosis clínica'] },
      forense: { titulo: 'Psicología forense', motivo: 'Psicología forense', cta: 'Pedir presupuesto',
        texto: 'Evaluaciones e informes periciales psicológicos para procedimientos penales, civiles y laborales. Cuéntanos tu caso y te damos un presupuesto sin compromiso.',
        enlace: ['/psicologia-gijon-vista-previa/psicologo-forense-gijon/', 'Ver psicología forense'] }
    };

    var historial = [];   // preguntas ya respondidas (para «Atrás»)
    var eleccion = null;  // clave de RESULTADOS
    var preferencia = ''; // modalidad elegida ('' = sin preferencia)

    var el = function (tag, cls, texto) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (texto) n.textContent = texto;
      return n;
    };
    var icono = function (id) {
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'icon');
      svg.setAttribute('aria-hidden', 'true');
      var use = document.createElementNS(ns, 'use');
      use.setAttribute('href', '#' + id);
      svg.appendChild(use);
      return svg;
    };
    var enlace = function (href, texto, cls) { var a = el('a', cls, texto); a.href = href; return a; };
    var boton = function (texto, accion) {
      var b = el('button', 'orientador-enlace', texto);
      b.type = 'button';
      b.addEventListener('click', accion);
      return b;
    };
    var progreso = function (fraccion) {
      var barra = el('div', 'orientador-progreso');
      barra.setAttribute('aria-hidden', 'true');
      var relleno = el('span');
      relleno.style.width = Math.round(fraccion * 100) + '%';
      barra.appendChild(relleno);
      return barra;
    };
    var pintar = function (nodos, foco) {
      orientador.textContent = '';
      nodos.forEach(function (n) { orientador.appendChild(n); });
      if (foco) {
        orientador.classList.add('is-animated'); // transición solo tras la primera interacción
        foco.focus(); // al cambiar de paso, el lector de pantalla lee la nueva pregunta
      }
    };

    var mostrarPregunta = function (clave, enfocar) {
      var p = PREGUNTAS[clave];
      var paso = historial.length + 1;
      var titulo = el('p', 'orientador-pregunta', p.texto);
      titulo.id = 'orientador-' + clave;
      titulo.tabIndex = -1;
      var grupo = el('div', 'orientador-opciones');
      grupo.setAttribute('role', 'group');
      grupo.setAttribute('aria-labelledby', titulo.id);
      p.opciones.forEach(function (o) {
        var b = el('button', 'orientador-opcion');
        b.type = 'button';
        b.appendChild(el('span', '', o[0]));
        b.appendChild(icono('i-arrow'));
        b.addEventListener('click', function () { elegir(clave, o[1]); });
        grupo.appendChild(b);
      });
      var pie = el('div', 'orientador-pie');
      pie.appendChild(el('span', '', 'Pregunta ' + paso));
      if (historial.length) pie.appendChild(boton('← Atrás', volver));
      pintar([progreso(Math.min(paso / 3, 0.9)), titulo, grupo, pie], enfocar ? titulo : null);
    };

    var mostrarResultado = function () {
      var r = RESULTADOS[eleccion];
      var titulo = el('p', 'orientador-titulo', r.titulo);
      titulo.tabIndex = -1;
      var nodos = [progreso(1), el('p', 'orientador-kicker', 'Te recomendamos'), titulo, el('p', 'orientador-texto', r.texto)];
      if (r.precio) nodos.push(el('p', 'orientador-precio', r.precio));
      if (preferencia === 'Online' && !r.online) {
        nodos.push(el('p', 'orientador-nota', 'Sobre la modalidad online para este servicio, pregúntanos al pedir cita.'));
      }

      var botones = el('div', 'btn-row');
      var cita = enlace('#cita', (r.cta || 'Pedir cita') + ' ', 'btn btn-light'); // estilos claros: la tarjeta es oscura
      cita.appendChild(icono('i-arrow'));
      cita.setAttribute('data-motivo', r.motivo);
      cita.setAttribute('data-origen', 'Formulario de contacto · Orientador');
      if (preferencia && (r.online || preferencia !== 'Online')) cita.setAttribute('data-modalidad', preferencia);
      botones.appendChild(cita);
      if (r.enlace) botones.appendChild(enlace(r.enlace[0], r.enlace[1], 'btn btn-outline-light'));
      nodos.push(botones);

      if (r.extra) {
        var extra = el('p', 'orientador-extra', r.extra[0]);
        extra.appendChild(enlace(r.extra[1], r.extra[2]));
        extra.appendChild(document.createTextNode('.'));
        nodos.push(extra);
      }
      if (r.crisis) {
        var crisis = el('p', 'orientador-crisis', 'Si estás pasando por un momento de crisis, no esperes: llama al ');
        crisis.appendChild(enlace('tel:024', '024'));
        crisis.appendChild(document.createTextNode(' (gratuito, 24 h) o al '));
        crisis.appendChild(enlace('tel:112', '112'));
        crisis.appendChild(document.createTextNode('.'));
        nodos.push(crisis);
      }

      var pie = el('div', 'orientador-pie');
      var acciones = el('div', 'orientador-acciones');
      acciones.appendChild(boton('← Atrás', volver));
      acciones.appendChild(boton('Volver a empezar', reiniciar));
      pie.appendChild(acciones);
      nodos.push(pie);
      pintar(nodos, titulo);
    };

    var elegir = function (clave, destino) {
      historial.push(clave);
      if (destino.indexOf('m:') === 0) {
        preferencia = destino.slice(2);
        mostrarResultado();
      } else if (destino.indexOf('r:') === 0) {
        eleccion = destino.slice(2);
        if (RESULTADOS[eleccion].modalidad) mostrarPregunta('modalidad', true);
        else mostrarResultado();
      } else {
        mostrarPregunta(destino, true);
      }
    };
    var volver = function () {
      var anterior = historial.pop();
      if (anterior === 'modalidad') preferencia = '';
      mostrarPregunta(anterior, true);
    };
    var reiniciar = function () {
      historial = [];
      eleccion = null;
      preferencia = '';
      mostrarPregunta('inicio', true);
    };

    mostrarPregunta('inicio', false); // sin foco al cargar, para no mover la página
  }

  /* ---------- Animaciones de entrada ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Enlace activo en el menú ---------- */
  var navLinks = nav.querySelectorAll('a[href^="#"]');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var target = document.querySelector(a.getAttribute('href'));
      if (target) spy.observe(target);
    });
  }

  /* ---------- Envío de formularios ----------
     Cada formulario envía a la URL de su atributo "action" (Formspree, Web3Forms,
     Getform, un script PHP propio...). Mientras la URL contenga "TU_ID", el
     formulario funciona en modo demostración y no envía nada. */
  // Absoluta en la web publicada (los formularios están también en subcarpetas). En la versión
  // sin servidor (herramientas/preparar-version-offline.py) cada página indica su ruta a la raíz en data-raiz.
  var SUCCESS_URL = (root.getAttribute('data-raiz') || '/') + 'gracias.html';

  document.querySelectorAll('form[data-lead-form]').forEach(function (form) {
    var status = form.querySelector('.form-status');

    function setStatus(text, type) {
      status.textContent = text;
      status.className = 'form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setStatus('');

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var trap = form.querySelector('[name="_gotcha"]');
      if (trap && trap.value) return; // bot

      var button = form.querySelector('[type="submit"]');
      var label = button.innerHTML;
      button.disabled = true;
      button.textContent = 'Enviando…';

      var endpoint = form.getAttribute('action') || '';
      var demo = !endpoint || endpoint.indexOf('TU_ID') !== -1;

      var request = demo
        ? new Promise(function (resolve) {
            setStatus('Modo demostración: el formulario aún no está conectado a ningún servicio de envío.', 'ok');
            setTimeout(resolve, 1600);
          })
        : fetch(endpoint, {
            method: 'POST',
            body: new FormData(form),
            headers: { Accept: 'application/json' }
          }).then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); });

      request.then(function () {
        window.location.href = SUCCESS_URL;
      }).catch(function () {
        setStatus('No hemos podido enviar tu solicitud. Llámanos al 659 205 648 o escríbenos por WhatsApp.', 'error');
        button.disabled = false;
        button.innerHTML = label;
      });
    });
  });

  /* ---------- Año actual en el pie ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
