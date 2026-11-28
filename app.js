```javascript
var PASS = "firdus2026";
var DEFAULT_UNITS = [
  { id: 1, lot: "LOT 10", code: "A-104", rooms: 1, floor: 4, area: 54.5, price: 136250, status: "Свободна" },
  { id: 2, lot: "LOT 11", code: "B-208", rooms: 2, floor: 8, area: 78.2, price: 195500, status: "Резерв" },
  { id: 3, lot: "LOT 14A", code: "C-312", rooms: 2, floor: 12, area: 86.0, price: 223600, status: "Свободна" },
  { id: 4, lot: "LOT 14A", code: "C-315", rooms: 3, floor: 15, area: 118.4, price: 319680, status: "Свободна" }
];

var units = JSON.parse(localStorage.getItem("firdus_units")) || DEFAULT_UNITS;
var rates = JSON.parse(localStorage.getItem("firdus_rates")) || { usdBuy: 357.50, rubSell: 4.48, updated: "базовый курс" };
var logoData = localStorage.getItem("firdus_logo") || "logo.png";

if (sessionStorage.getItem("firdus_ok") === "1") { document.getElementById("login-screen").style.display = "none"; }

function checkLogin() {
  if (document.getElementById("pwd-input").value === PASS) {
    sessionStorage.setItem("firdus_ok", "1");
    document.getElementById("login-screen").style.display = "none";
  } else { alert("Неверный пароль"); }
}

document.getElementById("usd-buy").value = rates.usdBuy;
document.getElementById("rub-sell").value = rates.rubSell;

function fmt(n) { return Math.round(n).toLocaleString("ru-RU"); }

function showNotice(txt) {
  var box = document.getElementById("sync-msg");
  box.textContent = txt;
  box.style.display = "block";
}

function saveRates() {
  rates.usdBuy = parseFloat(document.getElementById("usd-buy").value) || 357.50;
  rates.rubSell = parseFloat(document.getElementById("rub-sell").value) || 4.48;
  rates.updated = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  localStorage.setItem("firdus_rates", JSON.stringify(rates));
  renderTable();
}

function syncAll() {
  var btn = document.getElementById("sync-btn");
  btn.textContent = "Обновляем...";
  fetch("https://api.allorigins.win/get?url=" + encodeURIComponent("https://ameriabank.am/ru/"))
    .then(function(r) { return r.json(); })
    .then(function(d) {
      var txt = d.contents.replace(/<[^>]+>/g, " ");
      var um = txt.match(/USD\s+(\d{3}[.,]\d{2})\s+(\d{3}[.,]\d{2})/);
      var rm = txt.match(/RUB\s+(\d[.,]\d{2})\s+(\d[.,]\d{2})/);
      if (um && rm) {
        rates.usdBuy = parseFloat(um.slice(1, 2).join("").replace(",", "."));
        rates.rubSell = parseFloat(rm.slice(2, 3).join("").replace(",", "."));
        document.getElementById("usd-buy").value = rates.usdBuy;
        document.getElementById("rub-sell").value = rates.rubSell;
        saveRates();
        showNotice("Курс Ameriabank обновлён: 1 USD = " + rates.usdBuy + " AMD, 1 RUB = " + rates.rubSell + " AMD.");
      } else {
        saveRates();
        showNotice("Все цены в рублях пересчитаны по текущему курсу.");
      }
      btn.textContent = "Обновить курс Ameriabank и сайт";
    })
    .catch(function() {
      saveRates();
      btn.textContent = "Обновить курс Ameriabank и сайт";
      showNotice("Пересчёт выполнен по текущему курсу в панели.");
    });
}

function uploadLogo(e) {
  var file = e.target.files.item(0);
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(ev) {
    logoData = ev.target.result;
    localStorage.setItem("firdus_logo", logoData);
    document.getElementById("logo-preview").src = logoData;
    document.getElementById("logo-preview").style.display = "inline-block";
    document.getElementById("logo-status").textContent = "Новый логотип загружен";
  };
  reader.readAsDataURL(file);
}

function quickFilter(st) {
  document.getElementById("filter-status").value = st;
  renderTable();
}

function changeStatus(id, val) {
  units = units.map(function(u) { if (u.id === id) { u.status = val; } return u; });
  localStorage.setItem("firdus_units", JSON.stringify(units));
  renderTable();
}

function addUnit() {
  var lot = document.getElementById("new-lot").value.trim() || "LOT 14A";
  var code = document.getElementById("new-code").value.trim();
  var rooms = parseInt(document.getElementById("new-rooms").value) || 1;
  var floor = parseInt(document.getElementById("new-floor").value) || 1;
  var area = parseFloat(document.getElementById("new-area").value) || 50;
  var price = parseFloat(document.getElementById("new-price").value) || 100000;
  if (!code) { alert("Укажите номер квартиры"); return; }
  units.push({ id: Date.now(), lot: lot, code: code, rooms: rooms, floor: floor, area: area, price: price, status: "Свободна" });
  localStorage.setItem("firdus_units", JSON.stringify(units));
  renderTable();
}

function delUnit(id) {
  if (!confirm("Удалить квартиру?")) return;
  units = units.filter(function(u) { return u.id !== id; });
  localStorage.setItem("firdus_units", JSON.stringify(units));
  renderTable();
}

function exportBackup() {
  var blob = new Blob([JSON.stringify({ units: units, rates: rates }, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "firdus_backup.json";
  a.click();
}

function makeCell(tr, text, isBold, cls) {
  var td = document.createElement("td");
  if (cls) { td.className = cls; }
  if (isBold) {
    var b = document.createElement("strong");
    b.textContent = text;
    td.appendChild(b);
  } else {
    td.textContent = text;
  }
  tr.appendChild(td);
}

function renderTable() {
  var fl = document.getElementById("filter-lot").value;
  var fs = document.getElementById("filter-status").value;
  var cross = (rates.usdBuy / rates.rubSell).toFixed(2);
  document.getElementById("cross-rate-info").textContent = "Кросс-курс: 1 USD = " + cross + " RUB (" + rates.updated + ")";

  var freeList = units.filter(function(u) { return u.status === "Свободна"; });
  var resList = units.filter(function(u) { return u.status === "Резерв"; });
  var soldList = units.filter(function(u) { return u.status === "Продана"; });

  document.getElementById("kpi-free-cnt").textContent = freeList.length + " шт.";
  document.getElementById("kpi-free-list").textContent = freeList.map(function(u) { return u.code; }).join(", ") || "нет";
  document.getElementById("kpi-res-cnt").textContent = resList.length + " шт.";
  document.getElementById("kpi-res-list").textContent = resList.map(function(u) { return u.code; }).join(", ") || "нет";
  document.getElementById("kpi-all-cnt").textContent = units.length + " шт.";
  document.getElementById("kpi-sold-cnt").textContent = "Продано: " + soldList.length + " шт.";

  var tbody = document.getElementById("units-body");
  tbody.innerHTML = "";

  units.filter(function(u) { return (fl === "ALL" || u.lot === fl) && (fs === "ALL" || u.status === fs); }).forEach(function(u) {
    var rub = (u.price * rates.usdBuy) / rates.rubSell;
    var tr = document.createElement("tr");

    makeCell(tr, u.lot, true, "");
    makeCell(tr, u.code, true, "");
    makeCell(tr, u.rooms + " к.", false, "");
    makeCell(tr, u.floor + " эт.", false, "");
    makeCell(tr, u.area + " м2", false, "");
    makeCell(tr, "$" + fmt(u.price), false, "");
    makeCell(tr, fmt(rub) + " ₽", true, "rub-cell");
    makeCell(tr, fmt(rub * 0.2) + " ₽", false, "");
    makeCell(tr, fmt(rub * 0.8 / 24) + " ₽/мес", false, "");

    var tdSt = document.createElement("td");
    var sel = document.createElement("select");
    sel.className = u.status === "Свободна" ? "st-free" : (u.status === "Резерв" ? "st-res" : "st-sold");
    ["Свободна", "Резерв", "Продана"].forEach(function(optVal) {
      var opt = document.createElement("option");
      opt.value = optVal;
      opt.textContent = optVal;
      if (u.status === optVal) { opt.selected = true; }
      sel.appendChild(opt);
    });
    sel.onchange = function() { changeStatus(u.id, sel.value); };
    tdSt.appendChild(sel);
    tr.appendChild(tdSt);

    var tdPdf = document.createElement("td");
    var inp = document.createElement("input");
    inp.id = "cn-" + u.id;
    inp.placeholder = "Имя";
    inp.style.width = "85px";
    inp.style.padding = "5px";
    inp.style.marginRight = "4px";
    var btnPdf = document.createElement("button");
    btnPdf.className = "btn";
    btnPdf.textContent = "PDF";
    btnPdf.onclick = function() { downloadPDF(u.id); };
    tdPdf.appendChild(inp);
    tdPdf.appendChild(btnPdf);
    tr.appendChild(tdPdf);

    var tdDel = document.createElement("td");
    var btnDel = document.createElement("button");
    btnDel.textContent = "X";
    btnDel.onclick = function() { delUnit(u.id); };
    tdDel.appendChild(btnDel);
    tr.appendChild(tdDel);

    tbody.appendChild(tr);
  });
}

function downloadPDF(id) {
  var u = units.find(function(x) { return x.id === id; });
  var cn = document.getElementById("cn-" + id).value.trim();
  var rub = (u.price * rates.usdBuy) / rates.rubSell;

  document.getElementById("pdf-logo-img").src = logoData;
  document.getElementById("pdf-date").textContent = "Персональный расчёт от " + new Date().toLocaleDateString("ru-RU");
  document.getElementById("pdf-title").textContent = "Коммерческое предложение" + (cn ? " для " + cn : "");
  document.getElementById("pdf-unit-main").textContent = "Корпус: " + u.lot + " | Квартира: " + u.code + " | Статус: " + u.status;
  document.getElementById("pdf-unit-sub").textContent = "Комнат: " + u.rooms + " • Этаж: " + u.floor + " • Площадь: " + u.area + " м2";
  document.getElementById("pdf-usd").textContent = "$" + fmt(u.price) + " USD";
  document.getElementById("pdf-rub").textContent = "≈ " + fmt(rub) + " руб. (RUB)";
  document.getElementById("pdf-rate-note").textContent = "Пересчёт по курсу Ameriabank (наличный): 1 USD = " + rates.usdBuy + " AMD, 1 RUB = " + rates.rubSell + " AMD";
  document.getElementById("pdf-dp").textContent = fmt(rub * 0.2) + " руб. ($" + fmt(u.price * 0.2) + ")";
document.getElementById("pdf-rem").textContent = fmt(rub * 0.8) + " руб. ($" + fmt(u.price * 0.8) + ")";
document.getElementById("pdf-mon").textContent = fmt(rub * 0.8 / 24) + " руб. в мес. ($" + fmt(u.price * 0.8 / 24) + ")";
document.getElementById("pdf-qtr").textContent = fmt(rub * 0.8 / 8) + " руб. в кв. ($" + fmt(u.price * 0.8 / 8) + ")";
html2pdf().set({
margin: 0,
filename: "Firdus_" + u.code + ".pdf",
image: { type: "jpeg", quality: 0.98 },
html2canvas: { scale: 2, useCORS: true },
jsPDF: { unit: "pt", format: "a4", orientation: "portrait" }
}).from(document.getElementById("pdf-content")).save();
}
renderTable();
