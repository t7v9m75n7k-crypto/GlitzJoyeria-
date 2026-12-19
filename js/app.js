/* Glitz Joyería · catálogo con carrito y pedido por WhatsApp */
(function () {
  "use strict";

  // ===== Configuración =====
  var WHATSAPP = "593993507057";            // número de pedidos
  var FOTOS = "fotos/";                     // carpeta de fotos: fotos/CODIGO.jpg
  var STORE = "glitz_carrito_v1";
  // Base de datos (clave pública: solo puede LEER el catálogo)
  var SUPABASE_URL = "https://yyrugshmxhexemtmnabi.supabase.co";
  var SUPABASE_KEY = "sb_publishable_SeedlJF7aUuvnPiWdCcJJg_Prf1Ha_Q";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  var money = function (n) { return "$" + n; };
  var GEM = '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z M2 9h20 M9 3l-2 6 5 12 M15 3l2 6-5 12"/></svg>';

  var PRODUCTS = {};                        // código -> producto
  var photoOk = {};                         // código -> true si la foto existe

  // ===== Precios y opciones =====
  function optionOf(p, v) {
    if (!p.o) return null;
    for (var i = 0; i < p.o.length; i++) if (p.o[i].v === v) return p.o[i];
    return null;
  }
  function priceOf(p, v) {
    var o = optionOf(p, v);
    return o && o.p != null ? o.p : p.p;
  }
  function maxOf(p, v) {
    var o = optionOf(p, v);
    var max = o && o.max ? o.max : 99;
    var stock = o && o.stock != null ? o.stock : p.stock;   // lo que queda según la app
    return stock != null ? Math.min(max, stock) : max;
  }
  function optLabel(p, v) {
    if (!v) return "";
    return (p.k === "Talla" ? "Talla " : "Largo ") + v;
  }

  // ===== Carrito =====
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(STORE) || "[]"); } catch (e) { cart = []; }
  cart = cart.filter(function (l) { return PRODUCTS && l && l.c; });
  function save() { try { localStorage.setItem(STORE, JSON.stringify(cart)); } catch (e) {} }
  function find(c, v) {
    for (var i = 0; i < cart.length; i++) if (cart[i].c === c && (cart[i].v || null) === (v || null)) return cart[i];
    return null;
  }
  function count() { return cart.reduce(function (a, l) { return a + l.q; }, 0); }
  function total() {
    return cart.reduce(function (a, l) { var p = PRODUCTS[l.c]; return a + (p ? priceOf(p, l.v) * l.q : 0); }, 0);
  }

  var toastT;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  function addToCart(p, v) {
    if (p.ag) { toast("Este modelo está agotado"); return false; }
    var line = find(p.c, v);
    var cur = line ? line.q : 0;
    if (cur >= maxOf(p, v)) {
      var m = maxOf(p, v);
      toast(m === 1 ? "Solo queda 1 unidad de esta pieza" : "Solo quedan " + m + " unidades de esta pieza");
      return false;
    }
    if (line) line.q++; else cart.push({ c: p.c, v: v || null, q: 1 });
    save(); renderCart();
    var b = $("#openCart");
    b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
    return true;
  }

  function renderCart() {
    var n = count();
    var badge = $("#badge");
    badge.textContent = n;
    badge.hidden = n === 0;

    var ul = $("#lines");
    ul.innerHTML = "";
    cart.forEach(function (l) {
      var p = PRODUCTS[l.c];
      if (!p) return;
      var li = el("li", "line");

      var th = el("div", "th");
      var im = new Image();
      im.alt = "";
      im.onload = function () { photoOk[l.c] = true; };
      im.onerror = function () { im.remove(); };
      im.src = FOTOS + l.c + ".jpg";
      th.appendChild(im);

      var mid = el("div");
      mid.appendChild(el("div", "nm", p.n));
      mid.appendChild(el("div", "cd", "CÓD. " + l.c));          // el código solo se ve aquí
      if (l.v) mid.appendChild(el("div", "op", optLabel(p, l.v)));
      var q = el("div", "qty");
      var minus = el("button", null, "−"); minus.setAttribute("aria-label", "Menos");
      var qn = el("span", null, String(l.q));
      var plus = el("button", null, "+"); plus.setAttribute("aria-label", "Más");
      plus.disabled = l.q >= maxOf(p, l.v);
      minus.onclick = function () { l.q--; if (l.q <= 0) cart.splice(cart.indexOf(l), 1); save(); renderCart(); };
      plus.onclick = function () { if (l.q < maxOf(p, l.v)) { l.q++; save(); renderCart(); } };
      q.appendChild(minus); q.appendChild(qn); q.appendChild(plus);
      mid.appendChild(q);

      var right = el("div");
      right.appendChild(el("div", "pr", money(priceOf(p, l.v) * l.q)));
      var rm = el("button", "rm", "Quitar");
      rm.onclick = function () { cart.splice(cart.indexOf(l), 1); save(); renderCart(); };
      right.appendChild(rm);

      li.appendChild(th); li.appendChild(mid); li.appendChild(right);
      ul.appendChild(li);
    });

    $("#total").textContent = money(total());
    $("#drawer").classList.toggle("is-empty", cart.length === 0);
  }

  function openCart() {
    $("#scrim").hidden = false;
    requestAnimationFrame(function () {
      $("#scrim").classList.add("show");
      $("#drawer").classList.add("open");
    });
    $("#drawer").setAttribute("aria-hidden", "false");
    document.body.classList.add("lock");
  }
  function closeCart() {
    $("#scrim").classList.remove("show");
    $("#drawer").classList.remove("open");
    $("#drawer").setAttribute("aria-hidden", "true");
    document.body.classList.remove("lock");
    setTimeout(function () { if (!$("#drawer").classList.contains("open")) $("#scrim").hidden = true; }, 380);
  }

  // ===== Pedido por WhatsApp (aquí sí van los códigos) =====
  function buildMessage() {
    var web = /^https?:/.test(location.protocol);
    var out = ["Hola Glitz Joyería ✨", "Quiero hacer este pedido:", ""];
    cart.forEach(function (l, i) {
      var p = PRODUCTS[l.c];
      if (!p) return;
      var pr = priceOf(p, l.v);
      out.push((i + 1) + ") " + p.n + " · Cód. " + l.c);
      var det = [];
      if (l.v) det.push(optLabel(p, l.v));
      det.push(l.q + " × " + money(pr) + " = " + money(pr * l.q));
      out.push("   " + det.join(" · "));
      if (web && photoOk[l.c]) out.push("   Foto: " + new URL(FOTOS + l.c + ".jpg", location.href).href);
      out.push("");
    });
    out.push("TOTAL: " + money(total()));
    out.push("");
    out.push("Quedo atenta a la forma de pago y el envío. ¡Gracias!");
    return out.join("\n");
  }
  function sendWhatsApp() {
    if (!cart.length) { toast("Tu carrito está vacío"); return; }
    var url = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(buildMessage());
    var w = window.open(url, "_blank");
    if (!w) location.href = url;
  }

  // ===== Tarjetas de producto =====
  function pricesVary(p) {
    if (!p.o) return false;
    return p.o.some(function (o) { return o.p != null && o.p !== p.o[0].p; });
  }

  function buildCard(p, idx) {
    var card = el("article", "card reveal" + (p.ag ? " sold" : ""));
    card.style.setProperty("--d", (idx % 4) * 0.07 + "s");

    var pic = el("div", "pic");
    var ph = el("div", "ph"); ph.innerHTML = GEM; pic.appendChild(ph);
    var img = new Image();
    img.alt = p.n;
    img.loading = "lazy";
    img.decoding = "async";
    img.onload = function () { img.classList.add("ok"); photoOk[p.c] = true; ph.remove(); };
    img.onerror = function () { img.remove(); };
    img.src = FOTOS + p.c + ".jpg";
    pic.appendChild(img);
    if (p.ag) pic.appendChild(el("span", "tag-sold", "Agotado"));
    card.appendChild(pic);

    var body = el("div", "body");
    var top = el("div", "top");
    top.appendChild(el("span", "name", p.n));
    var price = el("span", "price");
    top.appendChild(price);
    body.appendChild(top);

    var selected = null;
    function paint() {
      price.innerHTML = "";
      if (pricesVary(p) && !selected) {
        var s = el("small", null, "desde");
        price.appendChild(s);
        price.appendChild(document.createTextNode(money(Math.min.apply(null, p.o.map(function (o) { return o.p != null ? o.p : p.p; })))));
      } else {
        price.textContent = money(priceOf(p, selected));
      }
    }

    var needsChoice = !p.ag && p.o && p.o.length > 1;
    if (needsChoice) {
      body.appendChild(el("div", "opt-label", p.k === "Talla" ? "Talla" : "Largo"));
      var chips = el("div", "chips");
      p.o.forEach(function (o) {
        var b = el("button", "chip", o.v);
        b.type = "button";
        b.onclick = function () {
          selected = o.v;
          Array.prototype.forEach.call(chips.children, function (c) { c.classList.remove("sel"); });
          b.classList.add("sel");
          paint();
        };
        chips.appendChild(b);
      });
      body.appendChild(chips);
    } else if (p.o && p.o.length === 1) {
      selected = p.o[0].v;
      body.appendChild(el("div", "fixed", optLabel(p, selected) + (p.o[0].max ? " · quedan " + p.o[0].max : "")));
    } else if (p.fijo) {
      selected = p.fijo;
      body.appendChild(el("div", "fixed", "Largo " + p.fijo));
    }
    paint();

    var add = el("button", "add", p.ag ? "Agotado" : "Agregar al carrito");
    add.type = "button";
    if (p.ag) add.disabled = true;
    add.onclick = function () {
      if (needsChoice && !selected) {
        toast(p.k === "Talla" ? "Elige tu talla primero" : "Elige el largo primero");
        card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
        return;
      }
      if (addToCart(p, selected)) {
        add.textContent = "Agregado ✓"; add.classList.add("done");
        setTimeout(function () { add.textContent = "Agregar al carrito"; add.classList.remove("done"); }, 1300);
      }
    };
    body.appendChild(add);
    card.appendChild(body);
    return card;
  }

  function buildGrids() {
    Object.keys(window.CATALOGO).forEach(function (sec) {
      var grid = $('.grid[data-sec="' + sec + '"]');
      if (!grid) return;
      window.CATALOGO[sec].forEach(function (p, i) {
        PRODUCTS[p.c] = p;
        grid.appendChild(buildCard(p, i));
      });
    });
  }

  // ===== Animaciones al deslizar (estilo Apple) =====
  function setupMotion() {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var nav = $("#nav"), hero = $("#inicio"), heroIn = $("#heroInner"), links = $("#links");

    // Aparecer
    if ("IntersectionObserver" in window && !reduce) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      document.querySelectorAll(".reveal").forEach(function (n) { io.observe(n); });
    } else {
      document.querySelectorAll(".reveal").forEach(function (n) { n.classList.add("in"); });
    }

    // Texto que se ilumina palabra por palabra
    var scrub = $("#scrub");
    var words = scrub.textContent.trim().split(/\s+/);
    scrub.innerHTML = "";
    var spans = words.map(function (w) {
      var s = el("span", null, w);
      scrub.appendChild(s); scrub.appendChild(document.createTextNode(" "));
      return s;
    });

    var secs = ["inicio", "calidad", "anillos", "aretes", "pulseras", "contacto"].map(function (id) { return document.getElementById(id); });
    var anchors = {};
    Array.prototype.forEach.call(links.children, function (a) { anchors[a.dataset.sec] = a; });
    var current = "";

    var ticking = false;
    function frame() {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight;
      nav.classList.toggle("scrolled", y > 8);

      if (!reduce) {
        // Portada
        var span = hero.offsetHeight - vh;
        var p = Math.max(0, Math.min(1, y / span));
        heroIn.style.transform = "translate3d(0," + (-p * 70) + "px,0) scale(" + (1 - p * 0.2) + ")";
        heroIn.style.opacity = String(Math.max(0, 1 - p * 1.5));

        // Texto de calidad
        var r = scrub.getBoundingClientRect();
        var start = vh * 0.85, end = vh * 0.4;
        var q = Math.max(0, Math.min(1, (start - r.top) / (start - end + r.height * 0.5)));
        var lit = Math.round(q * spans.length);
        for (var i = 0; i < spans.length; i++) spans[i].classList.toggle("lit", i < lit);
      } else {
        spans.forEach(function (s) { s.classList.add("lit"); });
      }

      // Sección activa en el menú
      var act = secs[0].id;
      for (var k = 0; k < secs.length; k++) {
        if (secs[k].getBoundingClientRect().top <= vh * 0.35) act = secs[k].id;
      }
      if (act !== current) {
        if (anchors[current]) anchors[current].classList.remove("on");
        current = act;
        var a = anchors[act];
        if (a) {
          a.classList.add("on");
          links.scrollTo({ left: a.offsetLeft - links.clientWidth / 2 + a.clientWidth / 2, behavior: "smooth" });
        }
      }
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame();
  }

  // ===== Precios y agotados desde la app =====
  // Lo que no esté en la base se queda como dice data.js
  function applyStock(catalog, rows) {
    var db = {};
    // lo marcado agotado en data.js se queda agotado aunque la base tenga stock
    Object.keys(catalog).forEach(function (sec) { catalog[sec].forEach(function (p) { p.agFijo = !!p.ag; }); });
    rows.forEach(function (r) { db[r.codigo] = r; });
    function price(r, old) { return Number(r.precio) > 0 ? Number(r.precio) : old; }
    Object.keys(catalog).forEach(function (sec) {
      catalog[sec].forEach(function (p) {
        var r = db[p.c];
        if (r) {
          var old = p.p;
          p.p = price(r, p.p);
          (p.o || []).forEach(function (o) { if (o.p === old) o.p = p.p; });
          p.stock = r.cantidad;
          p.ag = r.cantidad > 0 ? 0 : 1;
          return;
        }
        // Modelos con un código por largo (ej. 139E + 18 cm = 139E18)
        if (!p.o) return;
        var found = false;
        p.o.forEach(function (o) {
          var x = db[p.c + parseInt(o.v, 10)];
          if (!x) return;
          found = true;
          o.p = price(x, o.p != null ? o.p : p.p);
          o.stock = x.cantidad;
        });
        if (!found) return;
        var left = p.o.filter(function (o) { return o.stock == null || o.stock > 0; });
        p.ag = left.length ? 0 : 1;
        if (left.length) {
          p.o = left;
          p.p = Math.min.apply(null, left.map(function (o) { return o.p != null ? o.p : p.p; }));
        }
      });
    });
  }

  function keepManualSoldOut(catalog) {
    Object.keys(catalog).forEach(function (sec) { catalog[sec].forEach(function (p) { if (p.agFijo) p.ag = 1; }); });
  }

  function loadStock() {
    if (!window.fetch) return Promise.resolve();
    var request = fetch(SUPABASE_URL + "/rest/v1/joyas?select=codigo,precio,cantidad", {
      headers: { apikey: SUPABASE_KEY }, cache: "no-store"
    }).then(function (res) {
      if (!res.ok) throw new Error("Supabase " + res.status);
      return res.json();
    });
    // si la base tarda o falla, la página se muestra igual
    var timeout = new Promise(function (ok, no) { setTimeout(function () { no(new Error("tiempo")); }, 4000); });
    return Promise.race([request, timeout])
      .then(function (rows) { applyStock(window.CATALOGO, rows); keepManualSoldOut(window.CATALOGO); })
      .catch(function (e) { console.warn("Sin datos de la base:", e.message); });
  }

  // ===== Inicio =====
  function init() {
    buildGrids();
    // quitar del carrito guardado lo que ya no exista
    cart = cart.filter(function (l) { return PRODUCTS[l.c] && !PRODUCTS[l.c].ag; });
    renderCart();
    setupMotion();

    $("#openCart").onclick = openCart;
    $("#closeCart").onclick = closeCart;
    $("#scrim").onclick = closeCart;
    $("#sendWa").onclick = sendWhatsApp;
    $("#clearCart").onclick = function () { cart = []; save(); renderCart(); };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCart(); });
  }

  function start() { loadStock().then(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  // Para pruebas
  window.__glitz = { buildMessage: buildMessage, cart: function () { return cart; }, add: addToCart, products: PRODUCTS };
})();
