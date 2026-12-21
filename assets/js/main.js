(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  /* ---------- Recipe variant toggles ----------
     Each recipe container holds radio groups (e.g. name="hydration", name="pan").
     Any element with data-when="group:value [group:value]" is shown only when
     every listed condition matches the current selection. All numbers are
     written in the HTML from the approved recipe tables; nothing is computed. */
  function applyVariants(box) {
    var state = {};
    box.querySelectorAll('.variant-picker input[type="radio"]:checked').forEach(function (r) {
      state[r.name] = r.value;
    });
    box.querySelectorAll("[data-when]").forEach(function (el) {
      var ok = el.getAttribute("data-when").trim().split(/\s+/).every(function (cond) {
        var p = cond.split(":");
        return state[p[0]] === p[1];
      });
      el.hidden = !ok;
    });
  }
  /* Remember the last selection per recipe on this device only (no tracking).
     Only values that exist as radio options are restored. */
  function store(op, key, val) {
    try {
      if (op === "get") return window.localStorage.getItem(key);
      window.localStorage.setItem(key, val);
    } catch (e) { /* storage unavailable: defaults still work */ }
    return null;
  }

  /* Optional ingredient checkboxes, one per ingredient row (never the total). */
  function addChecks(box) {
    var name = box.getAttribute("data-recipe") || "recipe";
    box.querySelectorAll("table.ingredients tbody tr:not(.total)").forEach(function (tr, i) {
      var th = tr.querySelector("th");
      if (!th || th.querySelector("input")) return;
      var label = document.createElement("label");
      label.className = "ing-label";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.id = "ing-" + name + "-" + i;
      var text = document.createElement("span");
      text.className = "ing-text";
      while (th.firstChild) text.appendChild(th.firstChild);
      label.appendChild(cb);
      label.appendChild(text);
      th.appendChild(label);
      cb.addEventListener("change", function () { tr.classList.toggle("is-checked", cb.checked); });
    });
  }
  function clearChecks(box) {
    box.querySelectorAll(".ing-label input").forEach(function (cb) {
      cb.checked = false;
      cb.closest("tr").classList.remove("is-checked");
    });
  }

  document.querySelectorAll("[data-recipe]").forEach(function (box) {
    var key = "startergotchi:variant:" + box.getAttribute("data-recipe");
    var saved = null;
    try { saved = JSON.parse(store("get", key) || "null"); } catch (e) { saved = null; }
    if (saved && typeof saved === "object") {
      Object.keys(saved).forEach(function (group) {
        var r = box.querySelector('.variant-picker input[type="radio"][name="' + group + '"][value="' + String(saved[group]).replace(/"/g, "") + '"]');
        if (r) r.checked = true;
      });
    }
    addChecks(box);
    box.addEventListener("change", function (e) {
      if (!e.target || e.target.type !== "radio") return;
      applyVariants(box);
      // a ticked "450 g" must not silently carry over to a different variant's weight
      clearChecks(box);
      var state = {};
      box.querySelectorAll('.variant-picker input[type="radio"]:checked').forEach(function (r) { state[r.name] = r.value; });
      store("set", key, JSON.stringify(state));
    });
    applyVariants(box);
  });

  /* ---------- Keep screen awake (only where the Wake Lock API exists) ---------- */
  var wakeBtns = document.querySelectorAll("[data-wake]");
  if (wakeBtns.length && "wakeLock" in navigator) {
    var lock = null, wanted = false;
    var setPressed = function (on) {
      wakeBtns.forEach(function (b) { b.setAttribute("aria-pressed", on ? "true" : "false"); });
    };
    var acquire = function () {
      return navigator.wakeLock.request("screen").then(function (l) {
        lock = l;
        lock.addEventListener("release", function () { lock = null; if (!wanted) setPressed(false); });
        setPressed(true);
      }).catch(function () {
        // refused (battery saver, hidden tab, policy): turn the toggle back off and say so briefly
        wanted = false; lock = null; setPressed(false);
        wakeBtns.forEach(function (b) {
          b.textContent = "Can't keep awake here";
          window.setTimeout(function () { b.textContent = "Keep screen awake"; }, 3000);
        });
      });
    };
    wakeBtns.forEach(function (b) {
      b.hidden = false;
      b.addEventListener("click", function () {
        if (wanted) {
          wanted = false;
          if (lock) lock.release();
          lock = null;
          setPressed(false);
        } else {
          wanted = true;
          acquire();
        }
      });
    });
    document.addEventListener("visibilitychange", function () {
      if (wanted && !lock && document.visibilityState === "visible") acquire();
    });
  }

  /* ---------- Pet the Startergotchi (homepage mascot) ---------- */
  var pet = document.querySelector(".pet-btn");
  var hearts = document.querySelector(".hearts");
  if (pet && hearts) {
    var busy = false;
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var HEART = '<svg class="heart" viewBox="0 0 5 5" aria-hidden="true" focusable="false">' +
      '<path d="M1 0h1v1h1V0h1v1h1v2H4v1H3v1H2V4H1V3H0V1h1z"/></svg>';
    pet.addEventListener("click", function () {
      if (busy) return;                 // no pile-up from rapid taps
      busy = true;
      pet.classList.add("is-happy");
      var box = hearts.getBoundingClientRect();
      var m = pet.getBoundingClientRect();
      var cx = m.left - box.left + m.width / 2, top = m.top - box.top;
      // moving hearts rise from the lid; still (reduced-motion) hearts sit beside the jar
      var spots = still ? [[-64, 26], [50, 14], [54, 48]] : [[-34, 10], [-4, -2], [26, 10]];
      spots.forEach(function (s, i) {
        var wrap = document.createElement("span");
        wrap.innerHTML = HEART;
        var h = wrap.firstChild;
        h.style.left = (cx + s[0] - 7) + "px";
        h.style.top = (top + s[1]) + "px";
        if (!still) h.style.animationDelay = (i * 90) + "ms";
        else h.classList.add("show");
        hearts.appendChild(h);
      });
      window.setTimeout(function () {
        pet.classList.remove("is-happy");
        hearts.innerHTML = "";
        busy = false;
      }, 1300);
    });
  }

  /* ---------- Print ---------- */
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () { window.print(); });
  });
  var reopened = [];
  window.addEventListener("beforeprint", function () {
    document.querySelectorAll("details:not([open])").forEach(function (d) {
      d.setAttribute("open", "");
      reopened.push(d);
    });
  });
  window.addEventListener("afterprint", function () {
    reopened.forEach(function (d) { d.removeAttribute("open"); });
    reopened = [];
  });

  /* ---------- Feeding calculator ----------
     retained starter x ratio = grams EACH of flour and water
     yield = starter + 2 x food */
  var form = document.getElementById("feed-calc");
  if (form) {
    var input = form.querySelector("#starter-g");
    var err = form.querySelector("#starter-error");
    var outFlour = document.getElementById("out-flour");
    var outWater = document.getElementById("out-water");
    var outYield = document.getElementById("out-yield");
    var outRatio = document.getElementById("out-ratio");
    var outFormula = document.getElementById("out-formula");

    var fmt = function (n) {
      var r = Math.round(n * 10) / 10;
      return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)) + " g";
    };

    var update = function () {
      var raw = input.value.trim();
      var ratio = Number(form.querySelector('input[name="ratio"]:checked').value);
      var starter = Number(raw);
      var valid = raw !== "" && isFinite(starter) && starter > 0;
      outRatio.textContent = "1:" + ratio + ":" + ratio;
      if (!valid) {
        input.setAttribute("aria-invalid", "true");
        err.textContent = raw === "" ? "Enter how many grams of starter you are keeping." : "Enter a number of grams greater than 0.";
        outFlour.textContent = outWater.textContent = outYield.textContent = "—";
        outFormula.textContent = "";
        return;
      }
      input.removeAttribute("aria-invalid");
      err.textContent = "";
      var food = starter * ratio;
      outFlour.textContent = fmt(food);
      outWater.textContent = fmt(food);
      outYield.textContent = fmt(starter + 2 * food);
      outFormula.textContent = fmt(starter) + " starter × " + ratio + " = " + fmt(food) +
        " each of flour and water. " + fmt(starter) + " + 2 × " + fmt(food) + " = " + fmt(starter + 2 * food) + ".";
    };
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", function (e) { e.preventDefault(); update(); });
    update();
  }
})();
