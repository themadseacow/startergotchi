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
  document.querySelectorAll("[data-recipe]").forEach(function (box) {
    box.addEventListener("change", function (e) {
      if (e.target && e.target.type === "radio") applyVariants(box);
    });
    applyVariants(box);
  });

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
