/* ===================================================================
   PLAN SAG | Tres miradas sobre el Plan: Asomarse, Recorrer, Habitar
   - No oculta ninguna sección: cambia el orden y la profundidad.
   - Asomarse: el Plan en una pantalla (se lee ahí mismo).
   - Recorrer y Habitar: itinerarios con un hilo fijo abajo (paso, anterior,
     siguiente) que se sincroniza con lo que se está leyendo.
   - Recuerda la mirada y los pasos vistos sólo en este navegador.
   =================================================================== */
(function () {
  "use strict";
  const CLAVE = "plan-sag.mirada";
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } };
  const guardar = (v) => { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Itinerarios. destino: ancla de esta página o página aparte (externo: true). accion: algo que preparar al llegar. */
  const MIRADAS = {
    recorrer: {
      nombre: "Recorrer", tiempo: "una tarde",
      pasos: [
        { destino: "#fundamentos", t: "De la recta a la senda", d: "Las tres palabras del Plan: Líneas, Sendas y Ocasiones.", min: 4 },
        { destino: "#sendas", t: "Las cuatro Sendas", d: "Tocá cada Senda y leé sus Ocasiones y su pregunta abierta.", min: 10 },
        { destino: "#mapa", t: "¿Dónde ocurre cada Ocasión?", d: "Tocá un punto del mapa para leer su Ocasión.", min: 5 },
        { destino: "#pueblos", t: "Tu pueblo", d: "Elegí tu pueblo, o el más cercano, y mirá lo que propone el Plan.", min: 5, accion: "plan" },
        { destino: "#lineas", t: "Las Líneas", d: "Elegí una familia y abrí una línea para ver con qué se anuda.", min: 6 },
        { destino: "#documentos", t: "El tomo de lo que te interesó", d: "Descargalo o escuchalo en voz alta.", min: 2 },
        { destino: "#participacion", t: "Tu mirada", d: "Contale al Consejo qué ves desde tu lugar.", min: 5 }
      ]
    },
    habitar: {
      nombre: "Habitar", tiempo: "una temporada",
      pasos: [
        { destino: "#documentos", t: "Tomo 1 · De la recta a la senda", d: "Leelo o escuchalo completo: el informe del Consejo y los fundamentos.", min: 120, accion: "tomos" },
        { destino: "#sendas", t: "Las Sendas en sus tomos", d: "Cada Senda enlaza su tomo (2 a 5): leé las Ocasiones con sus datos y preguntas.", min: 240 },
        { destino: "#lineas", t: "Las 46 Líneas, familia por familia", d: "Abrí cada línea: sentido, nudos y pregunta abierta.", min: 90 },
        { destino: "#pueblos", t: "El estudio de los pueblos", d: "Datos censales, mensuras del siglo XIX, registros y líneas propuestas.", min: 60, accion: "estudio" },
        { destino: "#mapa", t: "El mapa de Ocasiones", d: "Sumá caminos rurales y escuelas en el control de capas.", min: 20 },
        { destino: "censos/", t: "Giles en sus censos", d: "Los censos 1980–2022 por radio censal, con el informe de cada uno.", min: 60, externo: true },
        { destino: "crecimiento-urbano/", t: "Poblamiento y Vegetación", d: "La Ciudad y los nueve Pagos en un SIG temporal, 1874–2026.", min: 60, externo: true },
        { destino: "presupuesto/", t: "El presupuesto de Giles", d: "Dieciocho años de cuentas municipales por tema.", min: 45, externo: true },
        { destino: "salud/", t: "La salud que cuenta", d: "Hospital, salas, presupuesto y áreas de influencia.", min: 45, externo: true },
        { destino: "#educacion", t: "El Aula", d: "Glosario y webs del Partido: mensuras, digesto, patrimonio, línea histórica.", min: 40 },
        { destino: "#participacion", t: "Aportar", d: "Escribile al Consejo con lo estudiado: una Ocasión, una pregunta, un desacuerdo.", min: 15 }
      ]
    }
  };

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const ir = (sel) => { const el = $(sel); if (el) el.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "start" }); };
  const duracion = (m) => m >= 60 ? (m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`) : `${m} min`;

  let estado = leer();          // { vista (pestaña), mirada (itinerario en curso), paso, vistos: {..}, hilo: bool }
  estado.vistos = estado.vistos || {};

  function preparar(p) {
    if (p.accion === "estudio" && window.mostrarVistaPueblos) window.mostrarVistaPueblos("estudio");
    if (p.accion === "plan" && window.mostrarVistaPueblos) window.mostrarVistaPueblos("plan");
    if (p.accion === "tomos") {
      const h = $("#acc-1-h");
      if (h && h.getAttribute("aria-expanded") !== "true") h.click();
    }
  }

  function marcarVisto(m, i) {
    const v = estado.vistos[m] = estado.vistos[m] || [];
    if (!v.includes(i)) v.push(i);
  }

  /* ---------- Pestañas de las tres miradas ---------- */
  function initPestanas() {
    const tabs = $$("#miradas .mirada-tab");
    if (!tabs.length) return;
    function mostrar(id, foco) {
      tabs.forEach(t => {
        const on = t.dataset.mirada === id;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        $("#" + t.getAttribute("aria-controls")).hidden = !on;
        if (on && foco) t.focus();
      });
      estado.vista = id; guardar(estado);
      pintarItinerarios();
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => mostrar(t.dataset.mirada));
      t.addEventListener("keydown", (e) => {
        let j = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % tabs.length;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") j = 0;
        if (e.key === "End") j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); mostrar(tabs[j].dataset.mirada, true); }
      });
    });
    window.mostrarMirada = mostrar;
    mostrar(["asomarse", "recorrer", "habitar"].includes(estado.vista) ? estado.vista : "asomarse");
  }

  /* ---------- Itinerarios dentro de cada panel ---------- */
  function pintarItinerarios() {
    Object.keys(MIRADAS).forEach(m => {
      const ol = $(`#itinerario-${m}`);
      if (!ol) return;
      const M = MIRADAS[m], vistos = estado.vistos[m] || [];
      ol.innerHTML = M.pasos.map((p, i) => `
        <li class="${vistos.includes(i) ? "visto" : ""}${estado.hilo && estado.mirada === m && estado.paso === i ? " actual" : ""}">
          <a href="${p.destino}" data-mirada="${m}" data-paso="${i}"${p.externo ? ' class="externo"' : ""}>
            <span class="it-n" aria-hidden="true">${i + 1}</span>
            <span class="it-t">${p.t}${p.externo ? ' <span class="it-aparte">se abre aparte ↗</span>' : ""}</span>
            <span class="it-d">${p.d}</span>
            <span class="it-min">${duracion(p.min)}</span>
            ${vistos.includes(i) ? '<span class="visually-hidden">(visto)</span>' : ""}
          </a>
        </li>`).join("");
      const total = M.pasos.reduce((a, p) => a + p.min, 0);
      const tot = $(`#total-${m}`);
      if (tot) tot.textContent = m === "habitar" ? `unas ${Math.round(total / 60)} horas, en varias sesiones` : `unos ${total} minutos`;
      const btn = $(`#empezar-${m}`);
      if (btn) btn.textContent = vistos.length && estado.mirada === m ? `Seguir donde quedé (paso ${Math.min((estado.paso || 0) + 1, M.pasos.length)})` : (m === "recorrer" ? "Empezar el recorrido" : "Empezar a habitar el Plan");
    });
  }

  /* ---------- El hilo: barra fija con el paso actual ---------- */
  let hilo, observando = false, silencio = 0;
  function crearHilo() {
    hilo = document.createElement("nav");
    hilo.className = "hilo";
    hilo.setAttribute("aria-label", "Recorrido elegido");
    hilo.hidden = true;
    hilo.innerHTML = `
      <div class="hilo-barra" aria-hidden="true"><i></i></div>
      <div class="hilo-cuerpo">
        <button type="button" class="hilo-btn hilo-ant" aria-label="Paso anterior">‹</button>
        <button type="button" class="hilo-info" aria-label="Ver el itinerario completo">
          <span class="hilo-mirada"></span>
          <span class="hilo-t"></span>
          <span class="hilo-d"></span>
        </button>
        <button type="button" class="hilo-btn hilo-sig">Siguiente <span aria-hidden="true">›</span></button>
        <button type="button" class="hilo-cerrar" aria-label="Cerrar el recorrido (se puede retomar desde el inicio)">×</button>
      </div>
      <p class="visually-hidden" aria-live="polite" id="hiloVivo"></p>`;
    document.body.appendChild(hilo);
    $(".hilo-ant", hilo).addEventListener("click", () => paso(estado.paso - 1, true));
    $(".hilo-sig", hilo).addEventListener("click", () => paso(estado.paso + 1, true));
    $(".hilo-info", hilo).addEventListener("click", () => { if (window.mostrarMirada) window.mostrarMirada(estado.mirada); ir("#miradas"); });
    $(".hilo-cerrar", hilo).addEventListener("click", () => { estado.hilo = false; guardar(estado); pintarHilo(); pintarItinerarios(); });
  }

  function pintarHilo() {
    if (!hilo) return;
    const M = MIRADAS[estado.mirada];
    const on = !!(estado.hilo && M);
    hilo.hidden = !on;
    document.body.classList.toggle("con-hilo", on);
    if (!on) return;
    const i = Math.max(0, Math.min(estado.paso || 0, M.pasos.length - 1)), p = M.pasos[i];
    $(".hilo-mirada", hilo).textContent = `${M.nombre} · paso ${i + 1} de ${M.pasos.length}`;
    $(".hilo-t", hilo).textContent = p.t + (p.externo ? " ↗" : "");
    $(".hilo-d", hilo).textContent = p.d;
    $(".hilo-barra i", hilo).style.width = ((i + 1) / M.pasos.length * 100) + "%";
    $(".hilo-ant", hilo).disabled = i === 0;
    const ultimo = i === M.pasos.length - 1;
    const sig = $(".hilo-sig", hilo);
    sig.innerHTML = ultimo ? "Terminar" : (M.pasos[i + 1].externo ? 'Siguiente <span aria-hidden="true">↗</span>' : 'Siguiente <span aria-hidden="true">›</span>');
    sig.title = ultimo ? "Cerrar el recorrido" : "Siguiente: " + M.pasos[i + 1].t;
  }

  function paso(i, moverse) {
    const M = MIRADAS[estado.mirada];
    if (!M) return;
    if (i >= M.pasos.length) { // terminar
      estado.hilo = false; guardar(estado); pintarHilo(); pintarItinerarios();
      if (window.mostrarMirada) window.mostrarMirada(estado.mirada);
      ir("#miradas");
      return;
    }
    i = Math.max(0, i);
    estado.paso = i; estado.hilo = true; marcarVisto(estado.mirada, i); guardar(estado);
    const p = M.pasos[i];
    pintarHilo(); pintarItinerarios();
    const vivo = $("#hiloVivo"); if (vivo) vivo.textContent = `Paso ${i + 1}: ${p.t}`;
    if (!moverse) return;
    if (p.externo) { estado.aparte = true; guardar(estado); location.href = p.destino; return; }
    preparar(p);
    ir(p.destino);
  }

  /* Sincroniza el paso con la sección que se está leyendo (sólo hacia pasos de esta página) */
  function observar() {
    if (observando || !("IntersectionObserver" in window)) return;
    observando = true;
    const io = new IntersectionObserver((es) => {
      if (!estado.hilo || Date.now() < silencio) return;
      const M = MIRADAS[estado.mirada]; if (!M) return;
      es.filter(e => e.isIntersecting).forEach(e => {
        const sel = "#" + e.target.id;
        const actual = M.pasos[estado.paso];
        if (actual && actual.destino === sel) return;
        const j = M.pasos.findIndex(p => p.destino === sel);
        if (j >= 0) { estado.paso = j; marcarVisto(estado.mirada, j); guardar(estado); pintarHilo(); pintarItinerarios(); }
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    const ids = new Set();
    Object.values(MIRADAS).forEach(M => M.pasos.forEach(p => { if (!p.externo) ids.add(p.destino); }));
    ids.forEach(s => { const el = $(s); if (el) io.observe(el); });
  }

  /* ---------- Asomarse: accesos rápidos ---------- */
  function initAsomarse() {
    $$("[data-ir-senda]").forEach(a => a.addEventListener("click", (e) => {
      if (!window.irAOcasion) return;
      e.preventDefault();
      window.irAOcasion(a.dataset.irSenda, "");
      ir("#sendas");
    }));
    const sel = $("#asomarseLugar"), btn = $("#asomarseVer");
    if (sel && btn) btn.addEventListener("click", () => {
      const v = sel.value;
      if (!v) { sel.focus(); return; }
      if (v === "cabecera") { ir("#mapa"); return; }
      if (window.mostrarVistaPueblos) window.mostrarVistaPueblos("plan");
      if (window.activarPueblo) window.activarPueblo(v);
      ir("#pueblos");
    });
    const op = $("#asomarseOpinar");
    if (op) op.addEventListener("click", () => {
      const s = $("#inputLocalidad"), v = sel && sel.value;
      const nombres = { azcuenaga: "Azcuénaga", cucullu: "Cucullú", ruiz: "Villa Ruiz", franklin: "Franklin", tuyuti: "Tuyutí", solis: "Solís", espil: "Villa Espil", alberto: "San Alberto", cabecera: "San Andrés de Giles", parajes: "Zona Rural / Otro Paraje" };
      if (s && v && nombres[v]) s.value = nombres[v];
    });
  }

  function init() {
    if (!$("#miradas")) return;
    if (estado.aparte) { silencio = Date.now() + 2500; estado.aparte = false; guardar(estado); } // al volver de una página aparte, no mover el paso
    crearHilo();
    initPestanas();
    initAsomarse();
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-mirada][data-paso]");
      if (a) { e.preventDefault(); estado.mirada = a.dataset.mirada; paso(+a.dataset.paso, true); return; }
      const b = e.target.closest("[data-empezar]");
      if (b) {
        estado.mirada = b.dataset.empezar;
        const v = estado.vistos[estado.mirada] || [];
        paso(v.length ? (estado.paso || 0) : 0, true);
      }
      const c = e.target.closest("[data-a-mirada]");
      if (c && window.mostrarMirada) { e.preventDefault(); window.mostrarMirada(c.dataset.aMirada); ir("#miradas"); }
    });
    observar();
    pintarHilo();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
