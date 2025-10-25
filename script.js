/* Простая модель калькуляции и полезные утилиты */
(function(){
  const $ = (id) => document.getElementById(id);
  const num = (el) => parseFloat(el.value.replace(',', '.')) || 0;
  const fmt = (n) => new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2}).format(n);

  // Сохранение/загрузка состояния через URL-параметры
  const keys = ["rate","hours","materials","overhead","margin","tax","discount","qty"];
  function stateFromInputs(){
    return Object.fromEntries(keys.map(k => [k, num($(k))]));
  }
  function applyState(s){
    keys.forEach(k => { if (k in s) $(k).value = s[k]; });
  }
  function shareUrl(){
    const s = stateFromInputs();
    const params = new URLSearchParams();
    keys.forEach(k => params.set(k, s[k]));
    return location.origin + location.pathname + "?" + params.toString();
  }
  function loadFromQuery(){
    const q = new URLSearchParams(location.search);
    const s = {};
    keys.forEach(k => { if (q.has(k)) s[k] = q.get(k); });
    applyState(s);
  }

  // Модель расчёта
  function compute(){
    const rate = num($("rate"));
    const hours = num($("hours"));
    const materials = num($("materials"));
    const overheadPct = num($("overhead"));
    const marginPct = num($("margin"));
    const taxPct = num($("tax"));
    const discountPct = num($("discount"));
    const qty = Math.max(1, Math.round(num($("qty")))); // целое и не меньше 1

    const labor = rate * hours;
    const base = labor + materials;
    const overhead = base * (overheadPct/100);

    const costBeforeProfit = base + overhead;
    const discount = costBeforeProfit * (discountPct/100);
    const afterDiscount = costBeforeProfit - discount;

    const profit = afterDiscount * (marginPct/100);
    const subtotal = afterDiscount + profit;

    const tax = subtotal * (taxPct/100);
    const totalPerUnit = subtotal + tax;
    const totalAll = totalPerUnit * qty;

    $("totalPerUnit").textContent = fmt(totalPerUnit);
    $("totalAll").textContent = fmt(totalAll);

    const breakdown = [
      ["Труд (ставка×часы)", labor],
      ["Материалы", materials],
      ["Накладные ("+overheadPct+"%)", overhead],
      ["Скидка ("+discountPct+"%)", -discount],
      ["Прибыль ("+marginPct+"%)", profit],
      ["Налог ("+taxPct+"%)", tax]
    ];

    const ul = $("breakdown");
    ul.innerHTML = "";
    breakdown.forEach(([label, value]) => {
      const li = document.createElement("li");
      li.className = "flex justify-between";
      li.innerHTML = `<span>${label}</span><span class="tabular-nums">${fmt(value)}</span>`;
      ul.appendChild(li);
    });

    return {
      rate, hours, materials, overheadPct, marginPct, taxPct, discountPct, qty,
      labor, base, overhead, discount, profit, tax, totalPerUnit, totalAll
    };
  }

  // Экспорты
  function exportJSON(){
    const data = compute();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json;charset=utf-8"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "calculation.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportCSV(){
    const d = compute();
    const rows = [
      ["Показатель","Значение"],
      ["Ставка, ₽/час", d.rate],
      ["Время, часов", d.hours],
      ["Материалы, ₽", d.materials],
      ["Накладные, %", d.overheadPct],
      ["Маржа, %", d.marginPct],
      ["Налог, %", d.taxPct],
      ["Скидка, %", d.discountPct],
      ["Количество, шт", d.qty],
      ["Труд, ₽", d.labor],
      ["Накладные, ₽", d.overhead],
      ["Скидка, ₽", -d.discount],
      ["Прибыль, ₽", d.profit],
      ["Налог, ₽", d.tax],
      ["Итого за единицу, ₽", d.totalPerUnit],
      ["Итого за партию, ₽", d.totalAll]
    ];
    const csv = rows.map(r => r.map(x => `"${String(x).replaceAll('"','""')}"`).join(";")).join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "calculation.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // Сброс
  function resetInputs(){
    ["rate","hours","materials","overhead","margin","tax","discount","qty"].forEach((id,i) => {
      const defaults = [1200,2,500,15,10,0,0,1];
      $(id).value = defaults[i];
    });
    compute();
    history.replaceState(null, "", location.pathname);
  }

  // Поделиться ссылкой
  function share(){
    const url = shareUrl();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        alert("Ссылка скопирована в буфер обмена");
      });
    } else {
      prompt("Скопируйте ссылку:", url);
    }
    history.replaceState(null, "", "?" + new URL(url).searchParams.toString());
  }

  // События
  $("calc").addEventListener("click", compute);
  $("reset").addEventListener("click", resetInputs);
  $("share").addEventListener("click", share);
  $("exportJson").addEventListener("click", exportJSON);
  $("exportCSV").addEventListener("click", exportCSV);

  // Авто-пересчёт при изменениях
  ["rate","hours","materials","overhead","margin","tax","discount","qty"].forEach(id => {
    $(id).addEventListener("input", compute);
  });

  // Инициализация
  loadFromQuery();
  compute();
})();