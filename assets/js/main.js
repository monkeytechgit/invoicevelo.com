/* =============================================================================
   InvoiceVelo — marketing site interactions
   Navigation, scroll reveals, counters, charts and the animated widgets that
   recreate the app. No dependencies.
   ========================================================================== */
(function () {
  "use strict";

  var CONTACT_EMAIL = "hello@invoicevelo.com";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var doc = document;
  doc.documentElement.classList.remove("no-js");

  /* ------------------------------------------------------------ helpers */
  function $(sel, root) {
    return (root || doc).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(sel));
  }
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var money0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  function fmt(value, format, dec) {
    if (format === "money") return money.format(value);
    if (format === "money0") return money0.format(value);
    if (format === "pct") return value.toFixed(dec == null ? 1 : dec) + "%";
    if (format === "x") return value.toFixed(dec == null ? 2 : dec) + "x";
    if (format === "compact") {
      if (value >= 1000) return "$" + (value / 1000).toFixed(value >= 10000 ? 0 : 1).replace(/\.0$/, "") + "K";
      return "$" + Math.round(value);
    }
    if (dec) return value.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return Math.round(value).toLocaleString("en-US");
  }
  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, reduceMotion ? Math.min(ms, 60) : ms);
    });
  }
  function ease(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  function tween(from, to, ms, onStep) {
    return new Promise(function (resolve) {
      if (reduceMotion) {
        onStep(to);
        return resolve();
      }
      var start = performance.now();
      function frame(now) {
        var t = Math.min(1, (now - start) / ms);
        onStep(from + (to - from) * ease(t));
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  /* Run a widget loop only while it is on screen. */
  var visibility = new WeakMap();
  var visObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (entries) {
            entries.forEach(function (e) {
              var st = visibility.get(e.target);
              if (!st) return;
              st.visible = e.isIntersecting;
              if (st.visible) {
                e.target.classList.add("is-live");
                st.waiters.splice(0).forEach(function (fn) {
                  fn();
                });
              }
            });
          },
          { threshold: 0.25 }
        )
      : null;

  function whenVisible(el) {
    var st = visibility.get(el);
    if (!st || st.visible) return Promise.resolve();
    return new Promise(function (r) {
      st.waiters.push(r);
    });
  }
  function widget(el, run) {
    var st = { visible: !visObserver, waiters: [] };
    visibility.set(el, st);
    if (visObserver) visObserver.observe(el);
    else el.classList.add("is-live");
    var api = {
      wait: function (ms) {
        return sleep(ms).then(function () {
          return whenVisible(el);
        });
      },
    };
    whenVisible(el).then(function () {
      run(api);
    });
  }

  /* ------------------------------------------------------------ header */
  var header = $(".site-header");
  var progress = $(".progress");
  var stickyCta = $(".sticky-cta");
  var heroEl = $(".hero");
  var ctaBand = $(".cta-band");
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (progress) {
      var h = doc.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
    }
    if (stickyCta) {
      var pastHero = heroEl ? y > heroEl.offsetTop + heroEl.offsetHeight - 120 : y > 500;
      var nearCta = false;
      if (ctaBand) {
        var r = ctaBand.getBoundingClientRect();
        nearCta = r.top < window.innerHeight && r.bottom > 0;
      }
      stickyCta.classList.toggle("show", pastHero && !nearCta && !doc.body.classList.contains("menu-open"));
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mega menu (desktop) */
  var megaBtn = $("[data-mega-toggle]");
  var mega = $("#mega-product");
  var megaTimer = null;
  var megaOpenedAt = 0;
  function setMega(open) {
    if (!megaBtn || !mega) return;
    if (open && !mega.classList.contains("open")) megaOpenedAt = Date.now();
    megaBtn.setAttribute("aria-expanded", open ? "true" : "false");
    mega.classList.toggle("open", open);
  }
  if (megaBtn && mega) {
    megaBtn.addEventListener("click", function (e) {
      e.preventDefault();
      clearTimeout(megaTimer);
      /* A click right after hover opened it should not close it again. */
      if (mega.classList.contains("open") && Date.now() - megaOpenedAt < 600) return;
      setMega(megaBtn.getAttribute("aria-expanded") !== "true");
    });
    var hoverable = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (hoverable) {
      [megaBtn, mega].forEach(function (el) {
        el.addEventListener("mouseenter", function () {
          clearTimeout(megaTimer);
          megaTimer = setTimeout(function () {
            setMega(true);
          }, 90);
        });
        el.addEventListener("mouseleave", function () {
          clearTimeout(megaTimer);
          megaTimer = setTimeout(function () {
            setMega(false);
          }, 220);
        });
      });
    }
    doc.addEventListener("click", function (e) {
      if (!mega.contains(e.target) && !megaBtn.contains(e.target)) setMega(false);
    });
    mega.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !mega.contains(e.relatedTarget) && e.relatedTarget !== megaBtn) setMega(false);
    });
  }

  /* Mobile menu */
  var burger = $(".burger");
  var mobile = $("#mobile-menu");
  function setMobile(open) {
    if (!burger || !mobile) return;
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobile.classList.toggle("open", open);
    mobile.setAttribute("aria-hidden", open ? "false" : "true");
    if ("inert" in mobile) mobile.inert = !open;
    doc.body.classList.toggle("menu-open", open);
    if (open) {
      var first = $(".mm-link, .mm-acc > button", mobile);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 250);
    }
    onScroll();
  }
  if (burger && mobile) {
    if ("inert" in mobile) mobile.inert = true;
    burger.addEventListener("click", function () {
      setMobile(burger.getAttribute("aria-expanded") !== "true");
    });
    $$("a", mobile).forEach(function (a) {
      a.addEventListener("click", function () {
        setMobile(false);
      });
    });
    $$(".mm-acc > button", mobile).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var panel = doc.getElementById(btn.getAttribute("aria-controls"));
        var open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        if (panel) panel.classList.toggle("open", open);
      });
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1080 && mobile.classList.contains("open")) setMobile(false);
    });
  }
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      setMega(false);
      if (mobile && mobile.classList.contains("open")) {
        setMobile(false);
        if (burger) burger.focus();
      }
    }
  });

  /* ------------------------------------------------------- scroll reveal */
  var revealObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (entries) {
            entries.forEach(function (e) {
              if (e.isIntersecting) {
                e.target.classList.add("is-in");
                revealObserver.unobserve(e.target);
              }
            });
          },
          { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
        )
      : null;
  $$("[data-reveal], .stat, .step").forEach(function (el) {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add("is-in");
  });
  /* Stagger children marked with data-stagger */
  $$("[data-stagger]").forEach(function (parent) {
    var step = parseInt(parent.getAttribute("data-stagger"), 10) || 80;
    Array.prototype.forEach.call(parent.children, function (child, i) {
      if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", "");
      child.style.setProperty("--d", String(i * step));
      if (revealObserver) revealObserver.observe(child);
      else child.classList.add("is-in");
    });
  });
  /* Index for CSS stagger (--i) */
  $$("[data-index-children]").forEach(function (parent) {
    Array.prototype.forEach.call(parent.children, function (c, i) {
      c.style.setProperty("--i", String(i));
    });
  });
  $$(".w-anim .tbl tbody").forEach(function (tb) {
    Array.prototype.forEach.call(tb.children, function (c, i) {
      c.style.setProperty("--i", String(i));
    });
  });
  $$(".w-anim, .bars, .vbars, .cal").forEach(function (el) {
    if (!visibility.has(el)) widget(el, function () {});
  });

  /* ------------------------------------------------------------ counters */
  function runCounter(el) {
    var to = parseFloat(el.getAttribute("data-count"));
    var from = parseFloat(el.getAttribute("data-from") || "0");
    var format = el.getAttribute("data-format") || "int";
    var dec = el.hasAttribute("data-dec") ? parseInt(el.getAttribute("data-dec"), 10) : null;
    var prefix = el.getAttribute("data-prefix") || "";
    var suffix = el.getAttribute("data-suffix") || "";
    var dur = parseInt(el.getAttribute("data-dur") || "1600", 10);
    return tween(from, to, dur, function (v) {
      el.textContent = prefix + fmt(v, format, dec) + suffix;
    });
  }
  $$("[data-count]").forEach(function (el) {
    widget(el, function () {
      runCounter(el);
    });
  });

  /* -------------------------------------------------------------- charts */
  function niceMax(v) {
    if (v <= 0) return 1;
    var exp = Math.pow(10, Math.floor(Math.log10(v)));
    var steps = [1, 1.25, 2, 2.5, 5, 10];
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] * exp >= v) return steps[i] * exp;
    }
    return 10 * exp;
  }
  /* Monotone cubic interpolation: smooth like the app, without overshoot. */
  function smoothPath(pts) {
    var n = pts.length;
    if (n < 2) return "";
    if (n === 2) return "M" + pts[0][0] + "," + pts[0][1] + "L" + pts[1][0] + "," + pts[1][1];
    var dx = [],
      dy = [],
      m = [],
      t = [];
    for (var i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1][0] - pts[i][0];
      dy[i] = pts[i + 1][1] - pts[i][1];
      m[i] = dy[i] / dx[i];
    }
    t[0] = m[0];
    t[n - 1] = m[n - 2];
    for (i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (m[i] === 0) {
        t[i] = 0;
        t[i + 1] = 0;
        continue;
      }
      var a = t[i] / m[i],
        b = t[i + 1] / m[i],
        s = a * a + b * b;
      if (s > 9) {
        var k = 3 / Math.sqrt(s);
        t[i] = k * a * m[i];
        t[i + 1] = k * b * m[i];
      }
    }
    var d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      var h = dx[i] / 3;
      d +=
        "C" +
        (pts[i][0] + h).toFixed(1) + "," + (pts[i][1] + h * t[i]).toFixed(1) + " " +
        (pts[i + 1][0] - h).toFixed(1) + "," + (pts[i + 1][1] - h * t[i + 1]).toFixed(1) + " " +
        pts[i + 1][0].toFixed(1) + "," + pts[i + 1][1].toFixed(1);
    }
    return d;
  }
  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs) {
    var el = doc.createElementNS(SVGNS, name);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function renderChart(wrap, cfg, animate) {
    var w = Math.max(260, wrap.clientWidth);
    var h = cfg.height || 220;
    var padL = cfg.noAxis ? 4 : 50,
      padR = 8,
      padT = 10,
      padB = cfg.noAxis ? 4 : 26;
    var all = [];
    cfg.series.forEach(function (s) {
      all = all.concat(s.data);
    });
    var minV = Math.min(0, Math.min.apply(null, all));
    var maxV = niceMax(Math.max.apply(null, all));
    var n = cfg.series[0].data.length;
    function x(i) {
      return padL + (i * (w - padL - padR)) / (n - 1);
    }
    function y(v) {
      return padT + (1 - (v - minV) / (maxV - minV)) * (h - padT - padB);
    }
    var svg = svgEl("svg", {
      class: "chart",
      viewBox: "0 0 " + w + " " + h,
      width: "100%",
      height: h,
      role: "img",
      "aria-label": cfg.label || "Chart",
      preserveAspectRatio: "none",
    });
    if (!cfg.noAxis) {
      var g = svgEl("g", { class: "grid" });
      var ax = svgEl("g", { class: "axis" });
      for (var gi = 0; gi <= 4; gi++) {
        var v = minV + ((maxV - minV) * gi) / 4;
        var yy = y(v);
        g.appendChild(svgEl("line", { x1: padL, x2: w - padR, y1: yy, y2: yy }));
        var tx = svgEl("text", { x: 0, y: yy + 4 });
        tx.textContent = v === 0 ? "$0" : fmt(v, "compact");
        ax.appendChild(tx);
      }
      if (cfg.labels) {
        var every = Math.max(1, Math.ceil(cfg.labels.length / Math.max(2, Math.floor(w / 90))));
        cfg.labels.forEach(function (lab, i) {
          if (i % every !== 0 && i !== cfg.labels.length - 1) return;
          if (i === cfg.labels.length - 1 && i % every !== 0 && (i % every) < every / 2) return;
          var t = svgEl("text", { x: x(i), y: h - 6, "text-anchor": i === 0 ? "start" : i === cfg.labels.length - 1 ? "end" : "middle" });
          t.textContent = lab;
          ax.appendChild(t);
        });
      }
      svg.appendChild(g);
      svg.appendChild(ax);
    }
    var lines = [];
    cfg.series.forEach(function (s) {
      var pts = s.data.map(function (v, i) {
        return [x(i), y(v)];
      });
      var d = cfg.straight
        ? pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join("")
        : smoothPath(pts);
      if (s.area !== false && cfg.area !== false) {
        var base = y(Math.max(0, minV));
        var area = svgEl("path", {
          class: "ar",
          d: d + "L" + pts[n - 1][0].toFixed(1) + "," + base + "L" + pts[0][0].toFixed(1) + "," + base + "Z",
          fill: s.fill || s.color,
          "fill-opacity": s.fillOpacity != null ? s.fillOpacity : 0.1,
        });
        svg.appendChild(area);
      }
      var path = svgEl("path", { class: "ln", d: d, stroke: s.color });
      if (s.dash) path.setAttribute("stroke-dasharray", s.dash);
      svg.appendChild(path);
      lines.push({ path: path, s: s, pts: pts });
    });
    var hl = svgEl("line", { class: "hover-line", y1: padT, y2: h - padB, x1: 0, x2: 0 });
    svg.appendChild(hl);
    var dots = cfg.series.map(function (s) {
      var c = svgEl("circle", { class: "hover-dot", r: 5, fill: "#fff", stroke: s.color, "stroke-width": 2.5 });
      svg.appendChild(c);
      return c;
    });
    wrap.innerHTML = "";
    wrap.appendChild(svg);
    var tip = doc.createElement("div");
    tip.className = "chart-tip";
    wrap.appendChild(tip);

    /* Draw-in animation */
    lines.forEach(function (l) {
      if (l.s.dash) return;
      var len = l.path.getTotalLength();
      if (animate && !reduceMotion) {
        l.path.style.strokeDasharray = len;
        l.path.style.strokeDashoffset = len;
        l.path.getBoundingClientRect();
        l.path.style.transition = "stroke-dashoffset 1.8s cubic-bezier(0.22,1,0.36,1)";
        requestAnimationFrame(function () {
          l.path.style.strokeDashoffset = "0";
        });
      }
    });
    requestAnimationFrame(function () {
      svg.classList.add("drawn");
    });

    /* Hover tooltip */
    function move(clientX) {
      var r = svg.getBoundingClientRect();
      var px = ((clientX - r.left) / r.width) * w;
      var i = Math.round(((px - padL) / (w - padL - padR)) * (n - 1));
      i = Math.max(0, Math.min(n - 1, i));
      var xx = x(i);
      hl.setAttribute("x1", xx);
      hl.setAttribute("x2", xx);
      var html = "<span>" + (cfg.labels ? cfg.labels[i] : "") + "</span>";
      cfg.series.forEach(function (s, si) {
        dots[si].setAttribute("cx", xx);
        dots[si].setAttribute("cy", y(s.data[i]));
        html += "<strong>" + (cfg.series.length > 1 ? s.name + ": " : "") + money.format(s.data[i]) + "</strong>";
      });
      tip.innerHTML = html;
      var topY = Math.min.apply(null, cfg.series.map(function (s) { return y(s.data[i]); }));
      tip.style.left = (xx / w) * r.width + "px";
      tip.style.top = (topY / h) * r.height - 8 + "px";
      wrap.classList.add("hovering");
    }
    svg.addEventListener("mousemove", function (e) {
      move(e.clientX);
    });
    svg.addEventListener("touchmove", function (e) {
      if (e.touches[0]) move(e.touches[0].clientX);
    }, { passive: true });
    svg.addEventListener("mouseleave", function () {
      wrap.classList.remove("hovering");
    });
    svg.addEventListener("touchend", function () {
      setTimeout(function () { wrap.classList.remove("hovering"); }, 1200);
    });
  }

  $$("[data-chart]").forEach(function (wrap) {
    var cfg;
    try {
      cfg = JSON.parse(wrap.getAttribute("data-chart"));
    } catch (e) {
      return;
    }
    wrap.classList.add("chart-wrap");
    wrap._cfg = cfg;
    var drawn = false;
    widget(wrap, function () {
      renderChart(wrap, wrap._cfg, true);
      drawn = true;
    });
    var lastW = 0;
    window.addEventListener("resize", function () {
      if (!drawn) return;
      clearTimeout(wrap._rt);
      wrap._rt = setTimeout(function () {
        if (Math.abs(wrap.clientWidth - lastW) < 4) return;
        lastW = wrap.clientWidth;
        renderChart(wrap, wrap._cfg, false);
      }, 150);
    });
    /* Historical / projection toggles inside the same widget */
    var host = wrap.closest(".w") || wrap.parentNode;
    $$("[data-series]", host).forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$("[data-series]", host).forEach(function (b) {
          b.classList.toggle("on", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        var alt = JSON.parse(btn.getAttribute("data-series"));
        wrap._cfg = Object.assign({}, wrap._cfg, alt);
        renderChart(wrap, wrap._cfg, true);
        var big = $("[data-series-total]", host);
        if (big && btn.getAttribute("data-total")) {
          big.setAttribute("data-count", btn.getAttribute("data-total"));
          big.setAttribute("data-from", "0");
          runCounter(big);
        }
        var lab = $("[data-series-label]", host);
        if (lab && btn.getAttribute("data-label")) lab.textContent = btn.getAttribute("data-label");
      });
    });
  });

  /* Sparklines inside KPI tiles */
  $$("[data-spark]").forEach(function (el) {
    var data = el.getAttribute("data-spark").split(",").map(Number);
    var w = 200,
      h = 60;
    var max = Math.max.apply(null, data),
      min = Math.min.apply(null, data);
    var pts = data.map(function (v, i) {
      return [(i * w) / (data.length - 1), h - 4 - ((v - min) / (max - min || 1)) * (h - 14)];
    });
    var d = smoothPath(pts);
    var svg = svgEl("svg", { viewBox: "0 0 " + w + " " + h, preserveAspectRatio: "none", "aria-hidden": "true" });
    var area = svgEl("path", { d: d + "L" + w + "," + h + "L0," + h + "Z", fill: "#fff", "fill-opacity": "0.18" });
    var line = svgEl("path", { d: d, fill: "none", stroke: "#fff", "stroke-width": "2", "vector-effect": "non-scaling-stroke" });
    svg.appendChild(area);
    svg.appendChild(line);
    el.replaceWith(svg);
    if (!reduceMotion) {
      area.style.opacity = "0";
      area.style.transition = "opacity 1s ease 0.6s";
      var len = 400;
      line.style.strokeDasharray = len;
      line.style.strokeDashoffset = len;
      line.style.transition = "stroke-dashoffset 1.8s cubic-bezier(0.22,1,0.36,1)";
      widget(svg, function () {
        line.style.strokeDashoffset = "0";
        area.style.opacity = "1";
      });
    }
  });

  /* Rings */
  $$("[data-ring]").forEach(function (el) {
    var pct = parseFloat(el.getAttribute("data-ring"));
    var c = $(".fg", el);
    var r = parseFloat(c.getAttribute("r"));
    var len = 2 * Math.PI * r;
    c.style.strokeDasharray = len;
    c.style.strokeDashoffset = len;
    widget(el, function () {
      c.style.strokeDashoffset = String(len * (1 - pct / 100));
    });
  });

  /* ------------------------------------------------------------ hero words */
  $$(".word-swap").forEach(function (box) {
    var words = $$("span", box);
    if (words.length < 2) return;
    var i = 0;
    words[0].classList.add("on");
    setInterval(function () {
      if (reduceMotion) return;
      var cur = words[i];
      cur.classList.remove("on");
      cur.classList.add("off");
      i = (i + 1) % words.length;
      var nxt = words[i];
      nxt.classList.remove("off");
      void nxt.offsetWidth;
      nxt.classList.add("on");
      setTimeout(function () {
        cur.classList.remove("off");
      }, 600);
    }, 2600);
  });

  /* ======================================================================
     Widgets
     ==================================================================== */
  function typeInto(el, text, speed) {
    el.innerHTML = "";
    var span = doc.createElement("span");
    var caret = doc.createElement("i");
    caret.className = "caret";
    el.appendChild(span);
    el.appendChild(caret);
    var i = 0;
    return new Promise(function (resolve) {
      function tick() {
        span.textContent = text.slice(0, ++i);
        if (i < text.length) setTimeout(tick, reduceMotion ? 0 : speed || 45);
        else {
          setTimeout(function () {
            caret.remove();
            resolve();
          }, 250);
        }
      }
      tick();
    });
  }
  function toast(el, show) {
    if (el) el.classList.toggle("show", show);
  }
  function press(btn) {
    if (!btn) return sleep(0);
    btn.classList.add("press");
    return sleep(180).then(function () {
      btn.classList.remove("press");
    });
  }

  /* Invoice builder: customer typed, lines added, totals computed, sent. */
  $$("[data-widget='builder']").forEach(function (el) {
    var cust = $("[data-b-customer]", el);
    var lines = $$(".line.pending", el);
    var sub = $("[data-b-sub]", el),
      tax = $("[data-b-tax]", el),
      tot = $("[data-b-total]", el);
    var send = $("[data-b-send]", el);
    var tst = $("[data-b-toast]", el.parentNode) || $("[data-b-toast]", el);
    var rate = parseFloat(el.getAttribute("data-tax") || "8.25");
    widget(el, async function (api) {
      for (;;) {
        lines.forEach(function (l) {
          l.classList.add("pending");
        });
        cust.classList.remove("focus");
        cust.innerHTML = '<span class="ph">Select a customer</span>';
        sub.textContent = money.format(0);
        tax.textContent = money.format(0);
        tot.textContent = money.format(0);
        toast(tst, false);
        await api.wait(700);
        cust.classList.add("focus");
        await typeInto(cust, cust.getAttribute("data-b-customer"), 55);
        cust.classList.remove("focus");
        var s = 0,
          t = 0;
        for (var i = 0; i < lines.length; i++) {
          await api.wait(450);
          var l = lines[i];
          l.classList.remove("pending");
          var amt = parseFloat(l.getAttribute("data-amount"));
          var taxable = l.getAttribute("data-taxable") === "1";
          var s0 = s,
            t0 = t;
          s += amt;
          if (taxable) t += Math.round(amt * rate) / 100;
          var s1 = s,
            t1 = t;
          tween(s0, s1, 600, function (v) { sub.textContent = money.format(v); });
          tween(t0, t1, 600, function (v) { tax.textContent = money.format(v); });
          tween(s0 + t0, s1 + t1, 600, function (v) { tot.textContent = money.format(v); });
        }
        await api.wait(900);
        await press(send);
        toast(tst, true);
        await api.wait(3400);
      }
    });
  });

  /* Invoice list: a row moves Sent → Viewed → Partially paid → Paid. */
  $$("[data-widget='invoice-list']").forEach(function (el) {
    var row = $("[data-live-row]", el);
    if (!row) return;
    var st = $(".st", row);
    var bal = $("[data-bal]", row);
    var total = parseFloat(row.getAttribute("data-total"));
    var paidCard = $("[data-paid-card]", el);
    var outCard = $("[data-out-card]", el);
    var paid0 = paidCard ? parseFloat(paidCard.getAttribute("data-v")) : 0;
    var out0 = outCard ? parseFloat(outCard.getAttribute("data-v")) : 0;
    var tst = $("[data-l-toast]", el.parentNode);
    var states = [
      ["sent", "Sent", total],
      ["viewed", "Viewed", total],
      ["partial", "Partially paid", total / 2],
      ["paid", "Paid", 0],
    ];
    widget(el, async function (api) {
      for (;;) {
        for (var i = 0; i < states.length; i++) {
          var s = states[i];
          st.className = "st " + s[0] + " pop";
          st.textContent = s[1];
          setTimeout(function () { st.classList.remove("pop"); }, 350);
          row.classList.add(s[0] === "paid" ? "flash-green" : "flash");
          var b0 = parseFloat(bal.getAttribute("data-v") || total);
          bal.setAttribute("data-v", s[2]);
          tween(b0, s[2], 700, function (v) { bal.textContent = money.format(v); });
          var collected = total - s[2];
          if (paidCard) tween(paid0, paid0 + collected, 700, function (v) { $(".sum-v", paidCard).textContent = money.format(v); });
          if (outCard) tween(out0, out0 - collected, 700, function (v) { $(".sum-v", outCard).textContent = money.format(v); });
          if (s[0] === "paid") toast(tst, true);
          await api.wait(1500);
          row.classList.remove("flash", "flash-green");
          await api.wait(s[0] === "paid" ? 2600 : 700);
        }
        toast(tst, false);
        bal.setAttribute("data-v", total);
        bal.textContent = money.format(total);
        if (paidCard) $(".sum-v", paidCard).textContent = money.format(paid0);
        if (outCard) $(".sum-v", outCard).textContent = money.format(out0);
        await api.wait(900);
      }
    });
  });

  /* Status timeline auto-play */
  $$("[data-widget='timeline']").forEach(function (el) {
    var steps = $$(".tl-step", el);
    var fill = $(".tl-fill", el);
    widget(el, async function (api) {
      for (;;) {
        for (var i = 0; i < steps.length; i++) {
          steps.forEach(function (s, j) {
            s.classList.toggle("done", j < i);
            s.classList.toggle("now", j === i);
          });
          if (fill) fill.style.width = (i / (steps.length - 1)) * 80 + "%";
          await api.wait(1300);
        }
        steps.forEach(function (s) {
          s.classList.add("done");
          s.classList.remove("now");
        });
        await api.wait(2200);
      }
    });
  });

  /* Estimate → invoice conversion */
  $$("[data-widget='convert']").forEach(function (el) {
    var btn = $(".convert-btn", el);
    var tst = $("[data-c-toast]", el.parentNode);
    widget(el, async function (api) {
      for (;;) {
        el.classList.remove("stamped", "step2");
        toast(tst, false);
        if (btn) btn.style.opacity = "0";
        await api.wait(1100);
        el.classList.add("stamped");
        await api.wait(1100);
        if (btn) {
          btn.style.transition = "opacity .4s";
          btn.style.opacity = "1";
          await api.wait(700);
          await press(btn);
          btn.style.opacity = "0";
        }
        el.classList.add("step2");
        await api.wait(700);
        toast(tst, true);
        await api.wait(3600);
      }
    });
  });

  /* Automatic reminders: an invoice passes its due date and joins the list
     by itself; once the payment is recorded it leaves the list. */
  $$("[data-widget='reminders']").forEach(function (el) {
    var fresh = $(".rem.new", el);
    var tst = $("[data-r-toast]", el.parentNode);
    var head = $("[data-r-count]", el);
    if (!fresh) return;
    var label = $(".rem-t span", fresh);
    var ic = $(".ms", fresh);
    var baseCount = head ? parseInt(head.getAttribute("data-n"), 10) : 0;
    var baseAmt = head ? parseFloat(head.getAttribute("data-amt")) : 0;
    var amt = parseFloat(fresh.getAttribute("data-amt"));
    function setHead(n, a) {
      if (head) head.textContent = n + " overdue invoices · " + money.format(a) + " to collect";
    }
    widget(el, async function (api) {
      for (;;) {
        fresh.classList.remove("sent", "show");
        ic.textContent = "schedule";
        label.textContent = "1 day late · added automatically";
        setHead(baseCount, baseAmt);
        toast(tst, false);
        await api.wait(1500);
        fresh.classList.add("show");
        setHead(baseCount + 1, baseAmt + amt);
        toast(tst, true);
        await api.wait(2800);
        toast(tst, false);
        await api.wait(1200);
        fresh.classList.add("sent");
        ic.textContent = "task_alt";
        label.textContent = "Payment recorded · leaves the list";
        await api.wait(2000);
        fresh.classList.remove("show");
        setHead(baseCount, baseAmt);
        await api.wait(1400);
      }
    });
  });

  /* Command palette: typed query filters the list */
  $$("[data-widget='cmdk']").forEach(function (el) {
    var input = $("[data-k-input]", el);
    var items = $$(".cmdk-item", el);
    var queries = JSON.parse(el.getAttribute("data-queries") || '["inv","rec","cust"]');
    widget(el, async function (api) {
      for (;;) {
        for (var q = 0; q < queries.length; q++) {
          items.forEach(function (it) {
            it.classList.remove("hide", "on");
          });
          input.innerHTML = '<span class="ph">Search or create…</span>';
          await api.wait(900);
          await typeInto(input, queries[q], 110);
          var shown = items.filter(function (it) {
            var hit = it.textContent.toLowerCase().indexOf(queries[q]) >= 0;
            it.classList.toggle("hide", !hit);
            return hit;
          });
          for (var s = 0; s < shown.length; s++) {
            shown.forEach(function (it, j) {
              it.classList.toggle("on", j === s);
            });
            await api.wait(550);
          }
          await api.wait(1200);
        }
      }
    });
  });

  /* Receipt → expense */
  $$("[data-widget='receipt']").forEach(function (el) {
    var receipt = $(".receipt", el);
    var row = $("[data-x-row]", el);
    var tst = $("[data-x-toast]", el.parentNode);
    widget(el, async function (api) {
      for (;;) {
        el.classList.remove("scanning");
        if (row) {
          row.style.opacity = "0";
          row.style.transform = "translateY(10px)";
        }
        if (receipt) {
          receipt.style.opacity = "1";
          receipt.style.transform = "";
        }
        toast(tst, false);
        await api.wait(900);
        void el.offsetWidth;
        el.classList.add("scanning");
        await api.wait(1700);
        if (receipt) {
          receipt.style.transform = "translateY(-12px) rotate(0deg) scale(0.9)";
          receipt.style.opacity = "0.35";
        }
        if (row) {
          row.style.transition = "opacity .6s, transform .6s";
          row.style.opacity = "1";
          row.style.transform = "none";
        }
        toast(tst, true);
        await api.wait(3600);
      }
    });
  });

  /* Bill of materials: a material price change re-costs the product */
  $$("[data-widget='bom']").forEach(function (el) {
    var row = $("[data-bom-row]", el);
    var unit = $("[data-bom-unit]", el);
    var costEl = $("[data-bom-cost]", el);
    var marginEl = $("[data-bom-margin]", el);
    var profitEl = $("[data-bom-profit]", el);
    var meterCost = $(".margin-meter .cost", el);
    var meterProfit = $(".margin-meter .profit", el);
    var price = parseFloat(el.getAttribute("data-price"));
    var base = parseFloat(el.getAttribute("data-cost"));
    var from = parseFloat(row.getAttribute("data-from"));
    var to = parseFloat(row.getAttribute("data-to"));
    var tst = $("[data-m-toast]", el.parentNode);
    function paint(cost) {
      costEl.textContent = money.format(cost);
      var margin = ((price - cost) / price) * 100;
      marginEl.textContent = margin.toFixed(1) + "%";
      if (profitEl) profitEl.textContent = money.format(price - cost);
      if (meterCost) meterCost.style.width = (cost / price) * 100 + "%";
      if (meterProfit) meterProfit.style.width = 100 - (cost / price) * 100 + "%";
    }
    widget(el, async function (api) {
      paint(base);
      for (;;) {
        await api.wait(1800);
        row.classList.add("hl");
        await tween(from, to, 900, function (v) {
          unit.textContent = money.format(v);
          paint(base + (v - from));
        });
        toast(tst, true);
        await api.wait(2800);
        toast(tst, false);
        row.classList.remove("hl");
        await tween(to, from, 700, function (v) {
          unit.textContent = money.format(v);
          paint(base + (v - from));
        });
        await api.wait(1200);
      }
    });
  });

  /* Flow diagram: light nodes in order */
  $$("[data-widget='flow']").forEach(function (el) {
    var nodes = $$(".flow-node", el);
    widget(el, async function (api) {
      for (;;) {
        for (var i = 0; i < nodes.length; i++) {
          nodes[i].classList.add("lit");
          await api.wait(650);
        }
        await api.wait(1600);
        nodes.forEach(function (n) {
          n.classList.remove("lit");
        });
        await api.wait(500);
      }
    });
  });

  /* Generic sequencer: toggles .on through children (e.g. cycling cards) */
  $$("[data-widget='cycle']").forEach(function (el) {
    var kids = $$("[data-cycle-item]", el);
    var ms = parseInt(el.getAttribute("data-ms") || "1600", 10);
    widget(el, async function (api) {
      var i = 0;
      for (;;) {
        kids.forEach(function (k, j) {
          k.classList.toggle("on", j === i);
        });
        await api.wait(ms);
        i = (i + 1) % kids.length;
      }
    });
  });

  /* Customer statement running balance */
  $$("[data-widget='statement']").forEach(function (el) {
    var rows = $$("tbody tr", el);
    var bal = $("[data-st-balance]", el);
    widget(el, async function (api) {
      for (;;) {
        var running = 0;
        rows.forEach(function (r) {
          r.style.opacity = "0.25";
        });
        bal.textContent = money.format(0);
        await api.wait(600);
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          r.style.transition = "opacity .4s";
          r.style.opacity = "1";
          r.classList.add("flash");
          var delta = parseFloat(r.getAttribute("data-delta"));
          var r0 = running;
          running += delta;
          var cell = $("[data-run]", r);
          var r1 = running;
          await tween(r0, r1, 500, function (v) {
            cell.textContent = money.format(v);
            bal.textContent = money.format(v);
          });
          await api.wait(450);
          r.classList.remove("flash");
        }
        await api.wait(3000);
      }
    });
  });

  /* Report tabs (clickable; auto-advance until the visitor interacts) */
  $$("[data-widget='rtabs']").forEach(function (el) {
    var tabs = $$(".rtab", el);
    var panels = $$(".rpanel", el);
    var touched = false;
    function show(i) {
      tabs.forEach(function (t, j) {
        t.classList.toggle("on", j === i);
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
      });
      panels.forEach(function (p, j) {
        p.classList.toggle("on", j === i);
        p.hidden = j !== i;
        if (j === i) {
          $$("[data-count]", p).forEach(runCounter);
          var bars = $(".bars", p);
          if (bars) {
            bars.classList.remove("is-live");
            void bars.offsetWidth;
            bars.classList.add("is-live");
          }
        }
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        touched = true;
        show(i);
      });
      t.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!k) return;
        e.preventDefault();
        touched = true;
        var n = (i + k + tabs.length) % tabs.length;
        show(n);
        tabs[n].focus();
      });
    });
    var start = Math.max(0, tabs.findIndex(function (t) { return t.classList.contains("on"); }));
    show(start);
    if (el.hasAttribute("data-auto")) {
      widget(el, async function (api) {
        var i = start;
        for (;;) {
          await api.wait(4200);
          if (touched) return;
          i = (i + 1) % tabs.length;
          show(i);
        }
      });
    }
  });

  /* Before / after toggle */
  $$("[data-widget='ba']").forEach(function (el) {
    var btns = $$(".ba-toggle button", el);
    var panels = $$(".ba-panel", el);
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        btns.forEach(function (x, j) {
          x.classList.toggle("on", j === i);
          x.setAttribute("aria-pressed", j === i ? "true" : "false");
        });
        panels.forEach(function (p, j) {
          p.classList.toggle("on", j === i);
          p.setAttribute("aria-hidden", j === i ? "false" : "true");
        });
      });
    });
  });

  /* Time-saved calculator (home) */
  $$("[data-widget='calc']").forEach(function (el) {
    var inputs = $$("input[type=range]", el);
    function val(name) {
      var i = $("input[name=" + name + "]", el);
      return i ? parseFloat(i.value) : 0;
    }
    function update() {
      inputs.forEach(function (i) {
        var p = ((i.value - i.min) / (i.max - i.min)) * 100;
        i.style.setProperty("--p", p + "%");
        var out = $("output[for=" + i.id + "]", el);
        if (out) out.textContent = (i.getAttribute("data-prefix") || "") + Number(i.value).toLocaleString("en-US") + (i.getAttribute("data-suffix") || "");
      });
      var docs = val("docs"),
        mins = val("mins"),
        rate = val("rate"),
        late = val("late");
      var hours = (docs * mins) / 60;
      var value = hours * rate;
      /* Unpaid follow-ups: 5 min per overdue invoice the reminders handle. */
      var followHours = (docs * (late / 100) * 5) / 60;
      $("[data-calc-hours]", el).textContent = (hours + followHours).toFixed(1);
      $("[data-calc-value]", el).textContent = money0.format(value + followHours * rate);
      $("[data-calc-year]", el).textContent = money0.format((value + followHours * rate) * 12);
      $("[data-calc-roi]", el).textContent = Math.max(1, Math.round((value + followHours * rate) / 9.99)) + "x";
    }
    inputs.forEach(function (i) {
      i.addEventListener("input", update);
    });
    update();
  });

  /* Plan picker (pricing) */
  $$("[data-widget='picker']").forEach(function (el) {
    var range = $("input[type=range]", el);
    var toggles = $$("input[type=checkbox]", el);
    var out = $(".picker-out", el);
    var plan = $(".po-plan", el);
    var why = $(".po-why", el);
    var cta = $(".po-cta", el);
    function update() {
      var p = ((range.value - range.min) / (range.max - range.min)) * 100;
      range.style.setProperty("--p", p + "%");
      var o = $("output[for=" + range.id + "]", el);
      if (o) o.textContent = range.value;
      var reasons = [];
      if (parseInt(range.value, 10) > 5) reasons.push("you create more than 5 estimates and invoices a month");
      toggles.forEach(function (t) {
        if (t.checked) reasons.push(t.getAttribute("data-reason"));
      });
      var pro = reasons.length > 0;
      out.classList.toggle("pro", pro);
      plan.textContent = pro ? "Pro — $9.99/mo" : "Free — $0";
      why.textContent = pro
        ? "Because " + reasons.join(", ") + ". Start with the 7-day Pro trial: you pay nothing if you cancel before it ends."
        : "Up to 5 estimates and invoices a month, unlimited customers, products and expenses. Upgrade any time.";
      if (cta) {
        cta.className = "btn po-cta " + (pro ? "btn-light" : "btn-ink");
        cta.querySelector("span").textContent = pro ? "Start 7-day Pro trial" : "Start free";
      }
    }
    range.addEventListener("input", update);
    toggles.forEach(function (t) {
      t.addEventListener("change", update);
    });
    update();
  });

  /* Contact form → opens the visitor's email app with the message ready */
  $$("[data-widget='contact']").forEach(function (form) {
    var ok = $(".form-ok", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var good = true;
      $$("[required]", form).forEach(function (f) {
        var bad = !f.value.trim() || (f.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value));
        f.classList.toggle("bad", bad);
        var err = f.parentNode.querySelector(".err");
        if (err) err.textContent = bad ? f.getAttribute("data-error") || "Required" : "";
        if (bad && good) {
          f.focus();
          good = false;
        }
      });
      if (!good) return;
      var data = new FormData(form);
      var topic = data.get("topic") || "General";
      var body =
        data.get("message") +
        "\n\n— " + data.get("name") +
        (data.get("company") ? "\n" + data.get("company") : "") +
        (data.get("size") ? "\nTeam size: " + data.get("size") : "") +
        "\n" + data.get("email");
      window.location.href =
        "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("[" + topic + "] Message from invoicevelo.com") +
        "&body=" + encodeURIComponent(body);
      if (ok) ok.classList.add("show");
    });
  });

  /* Year in footer */
  $$("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

/* Blog: topic filter on the index, active section in the article table of contents. */
(function () {
  "use strict";
  var bar = document.querySelector("[data-blog-filter]");
  var list = document.querySelector("[data-blog-list]");
  if (bar && list) {
    var empty = document.querySelector("[data-blog-empty]");
    var apply = function (cat) {
      var shown = 0;
      Array.prototype.forEach.call(bar.querySelectorAll("button"), function (b) {
        var on = b.getAttribute("data-cat") === cat;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      Array.prototype.forEach.call(list.children, function (card) {
        var show = cat === "all" || card.getAttribute("data-cat") === cat;
        card.hidden = !show;
        if (show) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    };
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-cat]");
      if (b) apply(b.getAttribute("data-cat"));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-jump-cat]"), function (a) {
      a.addEventListener("click", function () {
        apply(a.getAttribute("data-jump-cat"));
      });
    });
    var h = location.hash.replace("#", "");
    if (h && bar.querySelector('[data-cat="' + h + '"]')) apply(h);
  }

  var toc = document.querySelector(".toc");
  if (toc && "IntersectionObserver" in window) {
    var links = {};
    Array.prototype.forEach.call(toc.querySelectorAll("a"), function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && links[en.target.id]) {
            Object.keys(links).forEach(function (k) {
              links[k].classList.toggle("on", k === en.target.id);
            });
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    Array.prototype.forEach.call(document.querySelectorAll(".prose h2[id]"), function (h2) {
      io.observe(h2);
    });
  }
})();
