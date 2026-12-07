// Cartas para Nat.
// Doble toque abajo a la izquierda: leer. Doble toque arriba a la derecha: escribir.
// Las cartas viven en cartas.json dentro del repositorio, así se ven en cualquier teléfono.
(() => {
  const REPO = "abisaicarmona56-sketch/Natita";
  const API = `https://api.github.com/repos/${REPO}/contents/cartas.json`;
  const $ = id => document.getElementById(id);
  // Canal de avisos en ntfy.sh: Nat se suscribe a este nombre en la app ntfy.
  const NTFY_TEMA = "natita-cartas-i3po59s0w0";
  const PAGINA = "https://abisaicarmona56-sketch.github.io/Natita/";

  async function avisar(carta) {
    const r = await fetch("https://ntfy.sh/", {
      method: "POST",
      body: JSON.stringify({
        topic: NTFY_TEMA,
        title: "Tienes una carta nueva 💌",
        message: carta.titulo ? `«${carta.titulo}» te está esperando en tu sobre.` : "Te está esperando en tu sobre.",
        tags: ["love_letter"],
        click: PAGINA,
      }),
    });
    if (!r.ok) throw new Error(r.status);
  }

  let cartas = [];
  let sha = null;
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  // ---------- base64 con acentos ----------
  const aB64 = str => {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const deB64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), c => c.charCodeAt(0)));

  // ---------- leer y guardar ----------
  async function cargar() {
    try {
      const token = store.get("tokenCartas", "");
      const r = await fetch(`${API}?ref=main&t=${Date.now()}`, {
        headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        cache: "no-store",
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      sha = j.sha;
      cartas = JSON.parse(deB64(j.content));
    } catch {
      // Respaldo: la copia publicada en la página
      try {
        const r = await fetch(`cartas.json?t=${Date.now()}`, { cache: "no-store" });
        cartas = await r.json();
      } catch { cartas = []; }
    }
    if (!Array.isArray(cartas)) cartas = [];
    cartas.sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
    actualizarBuzon();
    return cartas;
  }

  async function subir(cambio, mensaje) {
    const token = store.get("tokenCartas", "");
    if (!token) throw new Error("Falta la llave de GitHub (abajo, en «Llave de GitHub»).");
    for (let intento = 0; intento < 2; intento++) {
      await cargar();
      const nuevas = cambio(cartas.slice());
      const r = await fetch(API, {
        method: "PUT",
        headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: mensaje, content: aB64(JSON.stringify(nuevas, null, 2) + "\n"), sha, branch: "main" }),
      });
      if (r.ok) { sha = (await r.json()).content.sha; cartas = nuevas; return; }
      if (r.status === 401 || r.status === 403) throw new Error("GitHub no aceptó la llave. Revisa que tenga permiso de Contents: Read and write en Natita.");
      if (r.status !== 409 && r.status !== 422) throw new Error(`GitHub respondió ${r.status}.`);
    }
    throw new Error("No se pudo guardar, intenta otra vez.");
  }

  // ---------- doble toque en las esquinas ----------
  let ultimo = { zona: null, t: 0 };
  window.addEventListener("pointerdown", e => {
    if (!$("lectura").hidden || !$("escritura").hidden) return;
    const W = innerWidth, H = innerHeight, x = e.clientX, y = e.clientY;
    const zona = x < W * 0.3 && y > H * 0.75 ? "leer" : x > W * 0.7 && y < H * 0.25 ? "escribir" : null;
    const ahora = performance.now();
    if (zona && zona === ultimo.zona && ahora - ultimo.t < 450) {
      ultimo = { zona: null, t: 0 };
      zona === "leer" ? abrirLectura() : abrirEscritura();
    } else ultimo = { zona, t: ahora };
  });
  document.querySelectorAll("[data-cerrar]").forEach(b => b.addEventListener("click", cerrar));
  window.addEventListener("keydown", e => { if (e.key === "Escape") cerrar(); });

  function cerrar() {
    escribiendo = null;
    $("lectura").hidden = true;
    $("escritura").hidden = true;
  }

  // ---------- lectura ----------
  const leidas = () => new Set(store.get("cartasLeidas", []));
  const fechaBonita = f => {
    const d = new Date(f);
    return isNaN(d) ? "" : d.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
  };

  function actualizarBuzon() {
    const b = $("buzon"), l = leidas();
    b.classList.toggle("hay", cartas.length > 0);
    b.classList.toggle("nueva", cartas.some(c => !l.has(c.id)));
  }

  async function abrirLectura() {
    $("lectura").hidden = false;
    $("lista").hidden = false;
    $("escena").hidden = true;
    const cont = $("sobres");
    cont.innerHTML = '<p class="vacio">buscando cartas…</p>';
    await cargar();
    pintarSobres();
  }

  function pintarSobres() {
    const cont = $("sobres"), l = leidas();
    cont.textContent = "";
    if (!cartas.length) {
      cont.innerHTML = '<p class="vacio">todavía no hay cartas…<br>pero pronto habrá una para ti ♥</p>';
      return;
    }
    for (const c of cartas) {
      const b = document.createElement("button");
      b.className = "mini";
      b.innerHTML = '<span class="sello">♥</span><span class="pie"></span>';
      b.querySelector(".pie").textContent = c.titulo || fechaBonita(c.fecha);
      if (!l.has(c.id)) b.insertAdjacentHTML("beforeend", '<span class="nueva">nueva</span>');
      b.addEventListener("click", () => abrirCarta(c));
      cont.appendChild(b);
    }
  }

  const espera = ms => new Promise(r => setTimeout(r, ms));
  let escribiendo = null;

  let actual = null, fase = 0;

  function abrirCarta(c) {
    const l = leidas(); l.add(c.id); store.set("cartasLeidas", [...l]); actualizarBuzon();
    $("lista").hidden = true;
    $("escena").hidden = false;
    const sobre = $("sobreGrande");
    sobre.hidden = false;
    sobre.className = "sobre";
    $("tocaSobre").hidden = false;
    $("hoja").hidden = true;
    actual = c; fase = 0;
    escribiendo = {};
    const yo = escribiendo;
    setTimeout(() => { if (escribiendo === yo && fase === 0) abrirSobre(); }, 900);
  }

  // Abre el sobre: se levanta la solapa, sale la carta y se despliega.
  async function abrirSobre() {
    if (fase === 1) return mostrarHoja();   // segundo toque: directo a la carta
    if (fase !== 0) return;
    fase = 1;
    const yo = escribiendo, sobre = $("sobreGrande");
    $("tocaSobre").hidden = true;
    sobre.classList.add("abierto");
    await espera(750);
    if (escribiendo !== yo || fase !== 1) return;
    sobre.classList.add("saliendo");
    await espera(1100);
    if (escribiendo !== yo || fase !== 1) return;
    sobre.classList.add("fuera");
    await espera(550);
    if (escribiendo !== yo || fase !== 1) return;
    mostrarHoja();
  }

  async function mostrarHoja() {
    if (fase === 2) return;
    fase = 2;
    const c = actual, yo = escribiendo, hoja = $("hoja");
    $("sobreGrande").hidden = true;
    $("tocaSobre").hidden = true;
    $("hojaFecha").textContent = fechaBonita(c.fecha);
    $("hojaTitulo").textContent = c.titulo || "";
    $("hojaTexto").textContent = "";
    hoja.hidden = false;
    await espera(700);
    if (escribiendo === yo) maquina(c.texto || "", yo);
  }

  $("sobreGrande").addEventListener("click", abrirSobre);

  // Sonido suave de tecla
  let audio;
  function tecla() {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const n = audio.sampleRate * 0.025, buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
      const src = audio.createBufferSource(), g = audio.createGain(), f = audio.createBiquadFilter();
      f.type = "highpass"; f.frequency.value = 1800; g.gain.value = 0.08;
      src.buffer = buf; src.connect(f).connect(g).connect(audio.destination); src.start();
    } catch {}
  }

  async function maquina(texto, yo) {
    const el = $("hojaTexto");
    const span = document.createTextNode("");
    const cursor = document.createElement("span");
    cursor.className = "cursor";
    el.append(span, cursor);
    let saltar = false;
    const alTocar = () => (saltar = true);
    $("hoja").addEventListener("click", alTocar, { once: true });
    const chars = [...texto];
    for (let i = 0; i < chars.length; i++) {
      if (escribiendo !== yo) return;
      if (saltar) { span.data = texto; break; }
      span.data += chars[i];
      const ch = chars[i];
      if (ch.trim()) tecla();
      await espera(ch === "\n" ? 380 : ".,;!?".includes(ch) ? 260 : ch === " " ? 70 : 40 + Math.random() * 60);
      if (i % 40 === 0) cursor.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    $("hoja").removeEventListener("click", alTocar);
  }

  $("volver").addEventListener("click", e => {
    e.stopPropagation();
    escribiendo = null;
    $("escena").hidden = true;
    $("lista").hidden = false;
    pintarSobres();
  });

  // ---------- escritura ----------
  async function abrirEscritura() {
    $("escritura").hidden = false;
    $("estado").textContent = "";
    $("token").value = "";
    $("config").open = !store.get("tokenCartas", "");
    $("guardadas").innerHTML = "<li>cargando…</li>";
    await cargar();
    pintarGuardadas();
  }

  function pintarGuardadas() {
    const ul = $("guardadas");
    ul.textContent = "";
    if (!cartas.length) { ul.innerHTML = "<li>aún no hay cartas</li>"; return; }
    for (const c of cartas) {
      const li = document.createElement("li");
      const s = document.createElement("span");
      s.textContent = `${fechaBonita(c.fecha)} · ${c.titulo || (c.texto || "").slice(0, 40)}`;
      const b = document.createElement("button");
      b.textContent = "borrar";
      b.addEventListener("click", async () => {
        if (b.dataset.seguro !== "1") { b.dataset.seguro = "1"; b.textContent = "¿seguro?"; return; }
        b.disabled = true;
        try {
          await subir(cs => cs.filter(x => x.id !== c.id), "Borrar carta");
          $("estado").textContent = "Carta borrada.";
          pintarGuardadas();
        } catch (err) { $("estado").textContent = err.message; b.disabled = false; }
      });
      li.append(s, b);
      ul.appendChild(li);
    }
  }

  $("guardar").addEventListener("click", async () => {
    const texto = $("nuevoTexto").value.trim();
    if (!texto) { $("estado").textContent = "Escribe algo primero."; return; }
    const carta = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      fecha: new Date().toISOString(),
      titulo: $("nuevoTitulo").value.trim(),
      texto,
    };
    const btn = $("guardar");
    btn.disabled = true;
    $("estado").textContent = "Guardando…";
    try {
      await subir(cs => [carta, ...cs], "Nueva carta");
      $("nuevoTexto").value = "";
      $("nuevoTitulo").value = "";
      $("estado").textContent = "¡Guardada! Nat ya la puede ver.";
      if ($("avisar").checked) {
        try { await avisar(carta); $("estado").textContent = "¡Guardada y le llegó el aviso a Nat!"; }
        catch { $("estado").textContent = "Carta guardada, pero no se pudo mandar el aviso."; }
      }
      pintarGuardadas();
    } catch (err) {
      $("estado").textContent = err.message;
      if (/llave/.test(err.message)) $("config").open = true;
    }
    btn.disabled = false;
  });

  $("guardarToken").addEventListener("click", () => {
    const v = $("token").value.trim();
    if (!v) return;
    store.set("tokenCartas", v);
    $("token").value = "";
    $("estado").textContent = "Llave guardada en este navegador.";
    $("config").open = false;
  });

  cargar();
})();
