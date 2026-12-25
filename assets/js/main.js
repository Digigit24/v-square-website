/* EMI वाचवा — site script: menu, calculators, lead forms, click burst */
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

  /* ---------- lead forms: check-eligibility callback + project finance enquiry ---------- */
  // Paste a form endpoint here (Google Apps Script, Formspree, CRM webhook…)
  // to receive leads. While empty, the forms validate and show a demo message.
  var LEAD_URL = "";

  var AREAS = {
    "pune": ["Baner","Pashan","Kharadi","Koregaon Park","Viman Nagar","Vishrantwadi","Wagholi","Dhanori","Hadapsar","Kothrud","Aundh","Balewadi","Magarpatta","Kalyani Nagar","Yerwada","Undri","Kondhwa","Wanowrie","Shivajinagar","Sinhagad Road","Bavdhan","Mundhwa","Lohegaon"],
    "pcmc": ["Wakad","Ravet","Kiwale","Pimpri","Chinchwad","Nigdi","Akurdi","Pimple Saudagar","Pimple Nilakh","Tathawade","Punawale","Thergaon","Moshi","Chikhali","Bhosari","Talawade","Hinjewadi"],
    "mumbai": ["Andheri","Bandra","Borivali","Powai","Goregaon","Malad","Kandivali","Dadar","Worli","Chembur","Ghatkopar","Mulund","Juhu","Santacruz","Vile Parle","Kurla","Byculla","Lower Parel","Dahisar","Jogeshwari"],
    "navi mumbai": ["Vashi","Nerul","Belapur CBD","Kharghar","Panvel","Airoli","Ghansoli","Kopar Khairane","Seawoods","Ulwe","Sanpada","Juinagar","Taloja","Dronagiri"],
    "thane": ["Thane West","Ghodbunder Road","Majiwada","Kolshet","Manpada","Kalwa","Mumbra","Naupada","Wagle Estate","Vartak Nagar","Hiranandani Estate","Kasarvadavali","Balkum","Pokhran Road"]
  };
  // suggest areas for the typed city (all areas when the city is unknown)
  var areaPicker = function (cityId, listId) {
    var city = $(cityId), dl = $(listId);
    var fill = function () {
      var list = AREAS[city.value.trim().toLowerCase()];
      if (!list) {
        list = [];
        Object.keys(AREAS).forEach(function (k) { AREAS[k].forEach(function (a) { if (list.indexOf(a) < 0) list.push(a); }); });
      }
      dl.innerHTML = "";
      list.forEach(function (a) { var o = document.createElement("option"); o.value = a; dl.appendChild(o); });
    };
    city.addEventListener("input", fill);
    city.addEventListener("change", fill);
    fill();
    return fill;
  };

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

  // o: { form, name, phone, email, consent, ok (thanks box id), collect(), sent, demo, after() }
  var leadForm = function (o) {
    var form = $(o.form);
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      var chk = function (id, test, msg) {
        var el = $(id), good = test(el.value.trim());
        $(id + "e").textContent = good ? "" : msg;
        el.setAttribute("aria-invalid", good ? "false" : "true");
        if (!good) ok = false;
      };
      chk(o.name, function (v) { return v.length >= 2; }, "Please enter your name.");
      chk(o.phone, function (v) { return /^[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")); }, "Enter a valid 10-digit mobile number.");
      chk(o.email, function (v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }, "Enter a valid email or leave it blank.");
      if (o.consent) {
        var agreed = $(o.consent).checked;
        $(o.consent + "e").textContent = agreed ? "" : "Please tick this so we can call you.";
        if (!agreed) ok = false;
      }
      if (!ok) {
        var bad = form.querySelector("[aria-invalid='true']");
        (bad || $(o.consent)).focus();
        $(o.ok).style.display = "none";
        return;
      }
      var lead = o.collect();
      lead.name = $(o.name).value.trim();
      lead.phone = "+91 " + $(o.phone).value.replace(/[\s-]/g, "");
      lead.email = $(o.email).value.trim();
      if (o.consent) lead.consent = "Yes";
      lead.page = location.href;
      var sent = sendLead(lead);
      $(o.ok + "t").textContent = sent ? o.sent : o.demo;
      $(o.ok + "n").textContent = lead.name.split(" ")[0];
      $(o.ok).style.display = "block";
      form.reset();
      if (o.after) o.after();
    });
  };

  if ($("lead-form")) {
    var fillAreas = areaPicker("fcity", "loclist");
    // arriving from a service card (?need=Business%20loan) preselects that need
    var need = (location.search.match(/[?&]need=([^&]*)/) || [])[1];
    if (need) {
      need = decodeURIComponent(need.replace(/\+/g, " ")).toLowerCase();
      Array.prototype.forEach.call($("fi").options, function (op) { if (op.text.toLowerCase() === need) op.defaultSelected = op.selected = true; });
    }
    leadForm({
      form: "lead-form", name: "fn", phone: "fp", email: "fe", consent: "fc", ok: "ok",
      collect: function () {
        return { form: "Callback request", city: $("fcity").value.trim(), location: $("floc").value.trim(), need: $("fi").value,
          amount: $("fa").value, time: $("ft").value, lang: $("fl").value };
      },
      sent: " We have received your request and will call you back.",
      demo: " Your callback request is ready. This is a demo form, so nothing has been sent yet.",
      after: fillAreas
    });
  }

  if ($("project-form")) {
    var fillProjectAreas = areaPicker("pcity", "ploclist");
    leadForm({
      form: "project-form", name: "pn", phone: "pp", email: "pe", consent: "pc", ok: "pok",
      collect: function () {
        return { form: "Project / construction finance enquiry", need: "Project / construction finance", company: $("pco").value.trim(),
          city: $("pcity").value.trim(), location: $("ploc").value.trim(), project_type: $("ptype").value, project_stage: $("pstage").value,
          amount: $("pamt").value, time: $("ptime").value, message: $("pmsg").value.trim() };
      },
      sent: " We have received your enquiry and will call you back.",
      demo: " Your enquiry is ready. This is a demo form, so nothing has been sent yet.",
      after: fillProjectAreas
    });
  }

  // quick enquiry: the footer QR opens it, and the QR's link (#enquiry) opens it on arrival
  var dlg = $("enquiry");
  if (dlg && dlg.showModal) {
    var openEnquiry = function () {
      if (!dlg.open) dlg.showModal();
      $("qn").focus();
    };
    Array.prototype.forEach.call(document.querySelectorAll("[data-enquiry]"), function (b) { b.addEventListener("click", openEnquiry); });
    dlg.querySelector("[data-close]").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () {
      $("qok").style.display = "none";
      if (location.hash === "#enquiry") history.replaceState(null, "", location.pathname + location.search);
    });
    if (location.hash === "#enquiry") openEnquiry();
    window.addEventListener("hashchange", function () { if (location.hash === "#enquiry") openEnquiry(); });
    leadForm({
      form: "quick-form", name: "qn", phone: "qp", email: "qe", ok: "qok",
      collect: function () { return { form: "Quick enquiry (footer QR)", need: $("qs").value }; },
      sent: " We have received your enquiry and will call you back.",
      demo: " Your enquiry is ready. This is a demo form, so nothing has been sent yet."
    });
  }

  /* ---------- click burst: a small shower of cash notes from every click ---------- */
  (function () {
    var motion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (!document.body.animate) return;

    // one cash note, drawn small: light green note, dark rim, centre and corner dots
    var NOTE = '<svg viewBox="0 0 60 32" aria-hidden="true">' +
      '<rect x="1" y="1" width="58" height="30" rx="4" fill="#3f9b3f"/>' +
      '<rect x="3.5" y="3.5" width="53" height="25" rx="2.5" fill="#86d06c"/>' +
      '<rect x="7" y="7" width="46" height="18" rx="1.5" fill="none" stroke="#5db552" stroke-width="1.2"/>' +
      '<circle cx="30" cy="16" r="6.2" fill="#3a933b"/>' +
      '<circle cx="18.5" cy="16" r="2.4" fill="#4ea84a"/><circle cx="41.5" cy="16" r="2.4" fill="#4ea84a"/>' +
      '<circle cx="7.5" cy="7.5" r="2.6" fill="#3a933b"/><circle cx="52.5" cy="7.5" r="2.6" fill="#3a933b"/>' +
      '<circle cx="7.5" cy="24.5" r="2.6" fill="#3a933b"/><circle cx="52.5" cy="24.5" r="2.6" fill="#3a933b"/>' +
      '<rect x="3.5" y="3.5" width="53" height="7" rx="2.5" fill="#fff" opacity=".18"/>' +
      '</svg>';
    var layer = null, live = 0, last = 0;
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    function done(el) { el.remove(); live--; }

    function burst(x, y) {
      if (!layer) {
        layer = document.createElement("div");
        layer.className = "burst-layer";
        layer.setAttribute("aria-hidden", "true");
        document.body.appendChild(layer);
      }
      var small = window.innerWidth < 600;
      var count = small ? 4 : 5;

      for (var i = 0; i < count; i++) {
        var el = document.createElement("span");
        el.className = "cash";
        el.innerHTML = NOTE;
        el.style.left = x + "px"; el.style.top = y + "px";
        layer.appendChild(el); live++;

        // fan the notes out upwards, then let them fall and flutter like a little money shower
        var a = (-90 + (i - (count - 1) / 2) * (small ? 34 : 30) + rnd(-10, 10)) * Math.PI / 180;
        var up = rnd(small ? 32 : 42, small ? 46 : 62) * -Math.sin(a);   // how high it pops
        var drop = rnd(small ? 45 : 55, small ? 65 : 85);                // where it lands below the click
        var u = 2 * up + 2 * Math.sqrt(up * up + up * drop), g = u + drop;
        var sx = Math.cos(a) * rnd(small ? 50 : 70, small ? 75 : 105);
        var spin = rnd(-110, 110), tilt = rnd(-35, 35);
        // a gentle sway, so the notes stay face-on like real falling cash
        var ax = rnd(22, 48), ay = rnd(18, 40), w = rnd(1.3, 2) * Math.PI * 2, ph = rnd(0, 6.28);
        var frame = function (t) {
          var px = sx * (2 * t - t * t), py = -u * t + g * t * t;
          var s = t < 0.1 ? 0.3 + 7 * t : 1 - 0.08 * t;
          var o = t < 0.1 ? t * 10 : t < 0.7 ? 1 : (1 - t) / 0.3;
          return { transform: "translate(-50%,-50%) translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px) perspective(300px)" +
            " rotate(" + (tilt + spin * t).toFixed(1) + "deg) rotateX(" + (ax * Math.sin(w * t + ph)).toFixed(1) + "deg)" +
            " rotateY(" + (ay * Math.sin(w * 0.8 * t + ph + 1)).toFixed(1) + "deg) scale(" + s.toFixed(3) + ")",
            opacity: +o.toFixed(3), offset: t };
        };
        var frames = [];
        for (var f = 0; f <= 12; f++) frames.push(frame(f / 12));
        el.animate(frames, {
          duration: rnd(1150, 1350),
          delay: i * 22,
          easing: "linear",
          fill: "backwards"
        }).onfinish = (function (n) { return function () { done(n); }; })(el);
      }
    }

    document.addEventListener("click", function (e) {
      if (motion && motion.matches) return;
      if (e.detail === 0) return;                 // keyboard "clicks" have no pointer position
      var now = Date.now();
      if (now - last < 80 || live > 50) return;   // label + checkbox double clicks, rapid spam
      last = now;
      burst(e.clientX, e.clientY);
    });
  })();
})();
