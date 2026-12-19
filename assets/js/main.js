/* EMI वाचवा — site script: menu, calculators, callback form, click burst */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- helpers ---------- */
  var inr = function (n) { return "₹ " + Math.round(n).toLocaleString("en-IN"); };
  var digits = function (s) { return +String(s).replace(/[^\d.]/g, "") || 0; };
  function emi(p, ratePct, months) {
    var r = ratePct / 1200;
    if (p <= 0 || months <= 0) return 0;
    if (r === 0) return p / months;
    var k = Math.pow(1 + r, months);
    return (p * r * k) / (k - 1);
  }
  // keep an Indian-format amount field readable while typing (40,00,000)
  function moneyField(el, onChange) {
    if (!el) return;
    el.addEventListener("input", function () {
      var n = Math.round(digits(el.value));
      el.value = n ? n.toLocaleString("en-IN") : "";
      onChange();
    });
  }

  /* ---------- header: mobile menu + services dropdown ---------- */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  if (toggle && header) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }
  document.querySelectorAll(".menu-btn").forEach(function (btn) {
    var wrap = btn.parentElement;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = wrap.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    document.querySelectorAll(".has-menu.open").forEach(function (w) {
      if (!w.contains(e.target)) { w.classList.remove("open"); w.querySelector(".menu-btn").setAttribute("aria-expanded", "false"); }
    });
    if (header && header.classList.contains("nav-open") && e.target.closest && e.target.closest(".main-nav a")) {
      header.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".has-menu.open").forEach(function (w) { w.classList.remove("open"); });
    if (header) header.classList.remove("nav-open");
  });

  /* ---------- home: EMI savings calculator ---------- */
  if ($("emi-calc")) {
    var calc = function () {
      var p = digits($("c-amt").value);
      var r1 = +$("c-r1").value || 0, r2 = +$("c-r2").value || 0;
      var m = Math.round(Math.max(1, Math.min(40, +$("c-yrs").value || 1)) * 12);
      var e1 = emi(p, r1, m), e2 = emi(p, r2, m), d = Math.max(0, e1 - e2);
      $("c-e1").textContent = inr(e1);
      $("c-e2").textContent = inr(e2);
      $("c-save").textContent = inr(d);
    };
    moneyField($("c-amt"), calc);
    ["c-r1", "c-r2", "c-yrs"].forEach(function (id) { $(id).addEventListener("input", calc); });
    ["c-r1", "c-r2"].forEach(function (id) {
      $(id).addEventListener("blur", function () { var v = +this.value; if (v) this.value = v.toFixed(2); });
    });
    calc();
  }

  /* ---------- services: top-up loan calculator ---------- */
  if ($("topup-calc")) {
    var tcalc = function () {
      var a = digits($("t-amt").value), r = +$("t-rate").value || 0, y = +$("t-yrs").value || 1;
      if (y > 15) { y = 15; $("t-yrs").value = 15; }
      if (y < 1) y = 1;
      var m = Math.round(y * 12), e = emi(a, r, m), tot = e * m, i = Math.max(0, tot - a), pp = tot > 0 ? (100 * a) / tot : 100;
      $("t-emi").textContent = inr(e);
      $("t-cap").textContent = "Top-up EMI per month at " + r.toFixed(2) + "%* for " + y + " years*";
      $("t-int").textContent = inr(i);
      $("t-tot").textContent = inr(tot);
      $("t-sp1").style.width = pp.toFixed(1) + "%";
      $("t-sp2").style.width = (100 - pp).toFixed(1) + "%";
    };
    // sliders and number fields stay in step
    var pair = function (numId, rangeId, isMoney) {
      var n = $(numId), s = $(rangeId);
      s.addEventListener("input", function () {
        n.value = isMoney ? (+s.value).toLocaleString("en-IN") : s.value;
        tcalc();
      });
      var sync = function () { s.value = isMoney ? digits(n.value) : n.value; tcalc(); };
      if (isMoney) moneyField(n, sync); else n.addEventListener("input", sync);
    };
    pair("t-amt", "t-amt-r", true);
    pair("t-rate", "t-rate-r", false);
    pair("t-yrs", "t-yrs-r", false);
    tcalc();
  }

  /* ---------- check eligibility: callback form ---------- */
  if ($("lead-form")) {
    // Paste a form endpoint here (Google Apps Script, Formspree, CRM webhook…)
    // to receive leads. While empty, the form validates and shows a demo message.
    var LEAD_URL = "";

    var AREAS = {
      "pune": ["Baner","Pashan","Kharadi","Koregaon Park","Viman Nagar","Vishrantwadi","Wagholi","Dhanori","Hadapsar","Kothrud","Aundh","Balewadi","Magarpatta","Kalyani Nagar","Yerwada","Undri","Kondhwa","Wanowrie","Shivajinagar","Sinhagad Road","Bavdhan","Mundhwa","Lohegaon"],
      "pcmc": ["Wakad","Ravet","Kiwale","Pimpri","Chinchwad","Nigdi","Akurdi","Pimple Saudagar","Pimple Nilakh","Tathawade","Punawale","Thergaon","Moshi","Chikhali","Bhosari","Talawade","Hinjewadi"],
      "mumbai": ["Andheri","Bandra","Borivali","Powai","Goregaon","Malad","Kandivali","Dadar","Worli","Chembur","Ghatkopar","Mulund","Juhu","Santacruz","Vile Parle","Kurla","Byculla","Lower Parel","Dahisar","Jogeshwari"],
      "navi mumbai": ["Vashi","Nerul","Belapur CBD","Kharghar","Panvel","Airoli","Ghansoli","Kopar Khairane","Seawoods","Ulwe","Sanpada","Juinagar","Taloja","Dronagiri"],
      "thane": ["Thane West","Ghodbunder Road","Majiwada","Kolshet","Manpada","Kalwa","Mumbra","Naupada","Wagle Estate","Vartak Nagar","Hiranandani Estate","Kasarvadavali","Balkum","Pokhran Road"]
    };
    var fillAreas = function () {
      var list = AREAS[$("fcity").value.trim().toLowerCase()];
      if (!list) {
        list = [];
        Object.keys(AREAS).forEach(function (k) { AREAS[k].forEach(function (a) { if (list.indexOf(a) < 0) list.push(a); }); });
      }
      var dl = $("loclist");
      dl.innerHTML = "";
      list.forEach(function (a) { var o = document.createElement("option"); o.value = a; dl.appendChild(o); });
    };
    $("fcity").addEventListener("input", fillAreas);
    $("fcity").addEventListener("change", fillAreas);
    fillAreas();

    var sendLead = function (d) {
      if (!LEAD_URL) return false;
      try {
        var name = "leadframe", fr = $(name);
        if (!fr) { fr = document.createElement("iframe"); fr.name = name; fr.id = name; fr.title = ""; fr.hidden = true; document.body.appendChild(fr); }
        var fm = document.createElement("form");
        fm.method = "POST"; fm.action = LEAD_URL; fm.target = name; fm.hidden = true;
        Object.keys(d).forEach(function (k) { var i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = d[k]; fm.appendChild(i); });
        document.body.appendChild(fm); fm.submit(); fm.remove();
        return true;
      } catch (e) { return false; }
    };

    $("lead-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, ok = true;
      var chk = function (id, test, msg) {
        var el = $(id), good = test(el.value.trim());
        $(id + "e").textContent = good ? "" : msg;
        el.setAttribute("aria-invalid", good ? "false" : "true");
        if (!good) ok = false;
      };
      chk("fn", function (v) { return v.length >= 2; }, "Please enter your name.");
      chk("fp", function (v) { return /^[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")); }, "Enter a valid 10-digit mobile number.");
      chk("fe", function (v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }, "Enter a valid email or leave it blank.");
      $("fce").textContent = $("fc").checked ? "" : "Please tick this so we can call you.";
      if (!$("fc").checked) ok = false;
      if (!ok) {
        var bad = f.querySelector("[aria-invalid='true']");
        (bad || $("fc")).focus();
        $("ok").style.display = "none";
        return;
      }
      var lead = {
        name: $("fn").value.trim(), phone: "+91 " + $("fp").value.replace(/[\s-]/g, ""), email: $("fe").value.trim(),
        city: $("fcity").value.trim(), location: $("floc").value.trim(), need: $("fi").value, amount: $("fa").value,
        time: $("ft").value, lang: $("fl").value, consent: "Yes", page: location.href
      };
      var sent = sendLead(lead);
      $("okt").textContent = sent
        ? " We have received your request and will call you back."
        : " Your callback request is ready. This is a demo form, so nothing has been sent yet.";
      $("okn").textContent = lead.name.split(" ")[0];
      $("ok").style.display = "block";
      f.reset();
      fillAreas();
    });
  }

  /* ---------- click burst: words fly out from every click ---------- */
  (function () {
    var motion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (!document.body.animate) return;

    var WORDS = ["Lower EMI", "Pay less", "वाचवा", "Top-up", "Balance transfer", "Lower rate",
                 "Shorter tenure", "Better terms", "One EMI", "Save more"];
    var INK = ["#1d4a27", "#8a6128", "#3a210b", "#17691d", "#d0281b"];
    var layer = null, live = 0, last = 0;

    function pick(n) {
      var pool = WORDS.slice(), out = [];
      while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      return out;
    }
    function done(el) { el.remove(); live--; }

    function burst(x, y) {
      if (!layer) {
        layer = document.createElement("div");
        layer.className = "burst-layer";
        layer.setAttribute("aria-hidden", "true");
        document.body.appendChild(layer);
      }
      var small = window.innerWidth < 600;
      var words = pick(small ? 4 : 5);
      var start = Math.random() * Math.PI * 2;

      var ring = document.createElement("span");
      ring.className = "burst-ring";
      ring.style.left = x + "px"; ring.style.top = y + "px";
      layer.appendChild(ring); live++;
      ring.animate(
        [{ transform: "scale(.2)", opacity: 0.9 }, { transform: "scale(1.6)", opacity: 0 }],
        { duration: 550, easing: "cubic-bezier(.2,.7,.3,1)" }
      ).onfinish = function () { done(ring); };

      words.forEach(function (w, i) {
        var el = document.createElement("span");
        el.className = "burst-word" + (i === 0 ? " dark" : "") + (/[\u0900-\u097F]/.test(w) ? " deva" : "");
        el.textContent = w;
        if (i) el.style.color = INK[Math.floor(Math.random() * INK.length)];
        el.style.left = x + "px"; el.style.top = y + "px";
        layer.appendChild(el); live++;

        var a = start + (i / words.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        var d = (small ? 55 : 75) + Math.random() * (small ? 35 : 50);
        var dx = Math.cos(a) * d, dy = Math.sin(a) * d;
        var rot = (Math.random() - 0.5) * 24;
        var c = "translate(-50%,-50%) ";
        var at = function (k, g, s, r) {
          return c + "translate(" + dx * k + "px," + (dy * k + g) + "px) scale(" + s + ") rotate(" + rot * r + "deg)";
        };
        el.animate([
          { transform: at(0, 0, 0.35, 0), opacity: 0, easing: "cubic-bezier(.2,.8,.3,1)" },
          { transform: at(0.78, 0, 1.06, 0.6), opacity: 1, offset: 0.3, easing: "ease-out" },
          { transform: at(0.92, 6, 1, 0.85), opacity: 1, offset: 0.68, easing: "ease-in" },
          { transform: at(1, 22, 0.9, 1), opacity: 0 }
        ], {
          duration: 1150 + Math.random() * 200,
          delay: i * 18,
          fill: "backwards"
        }).onfinish = function () { done(el); };
      });
    }

    document.addEventListener("click", function (e) {
      if (motion && motion.matches) return;
      if (e.detail === 0) return;                 // keyboard "clicks" have no pointer position
      var now = Date.now();
      if (now - last < 80 || live > 60) return;   // label + checkbox double clicks, rapid spam
      last = now;
      burst(e.clientX, e.clientY);
    });
  })();
})();
