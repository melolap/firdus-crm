var PASS = "firdus2026";
var DEFAULT_UNITS = [
  { id: 1, lot: "LOT 10", code: "A-104", rooms: 1, floor: 4, area: 54.5, price: 136250, status: "Свободна" },
  { id: 2, lot: "LOT 11", code: "B-208", rooms: 2, floor: 8, area: 78.2, price: 195500, status: "Резерв" },
  { id: 3, lot: "LOT 14A", code: "C-312", rooms: 2, floor: 12, area: 86.0, price: 223600, status: "Свободна" },
  { id: 4, lot: "LOT 14A", code: "C-315", rooms: 3, floor: 15, area: 118.4, price: 319680, status: "Свободна" }
];

var units = JSON.parse(localStorage.getItem("firdus_units")) || DEFAULT_UNITS;
var rates = JSON.parse(localStorage.getItem("firdus_rates")) || { usdBuy: 357.50, rubSell: 4.48 };
var logoData = localStorage.getItem("firdus_logo") || "";

if (sessionStorage.getItem("firdus_ok") === "1") { document.getElementById("login-screen").style.display = "none"; }

function checkLogin() {
  if (document.getElementById("pwd-input").value === PASS) {
    sessionStorage.setItem("firdus_ok", "1");
    document.getElementById("login-screen").style.display = "none";
  } else { alert("Неверный пароль"); }
}

document.getElementById("usd-buy").value = rates.usdBuy;
document.getElementById("rub-sell").value = rates.rubSell;
if (logoData) { document.getElementById("logo-status").textContent = "Логотип загружен"; }

function fmt(n) { return Math.round(n).toLocaleString("ru-RU"); }

function saveRates() {
  rates.usdBuy = parseFloat(document.getElementById("usd-buy").value) || 357.50;
  rates.rubSell = parseFloat(document.getElementById("rub-sell").value) || 4.48;
  localStorage.setItem("firdus_rates", JSON.stringify(rates));
  renderTable();
}

function uploadLogo(e) {
  var file = e.target.files.item(0);
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(ev) {
    logoData = ev.target.result;
    localStorage.setItem("firdus_logo", logoData);
    document.getElementById("logo-status").textContent = "Логотип загружен";
  };
  reader.readAsDataURL(file);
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

function renderTable() {
  var fl = document.getElementById("filter-lot").value;
  var fs = document.getElementById("filter-status").value;
  document.getElementById("cross-rate-info").textContent = "Кросс-курс: 1 USD = " + (rates.usdBuy / rates.rubSell).toFixed(2) + " RUB";
  var freeC = units.filter(function(u) { return u.status === "Свободна"; }).length;
  var resC = units.filter(function(u) { return u.status === "Резерв"; }).length;
  var soldC = units.filter(function(u) { return u.status === "Продана"; }).length;
  document.getElementById("stats-bar").innerHTML = '<span class="stat-pill">Свободно: <b>' + freeC + '</b></span><span class="stat-pill">Резерв: <b>' + resC + '</b></span><span class="stat-pill">Продано: <b>' + soldC + '</b></span>';
  var tbody = document.getElementById("units-body");
  tbody.innerHTML = "";
  units.filter(function(u) { return (fl === "ALL" || u.lot === fl) && (fs === "ALL" || u.status === fs); }).forEach(function(u) {
    var rub = (u.price * rates.usdBuy) / rates.rubSell;
    var stClass = u.status === "Свободна" ? "st-free" : (u.status === "Резерв" ? "st-res" : "st-sold");
    var tr = document.createElement("tr");
    tr.innerHTML = '<td><b>' + u.lot + '</b></td><td>' + u.code + '</td><td>' + u.rooms + ' к.</td><td>' + u.floor + ' эт.</td><td>' + u.area + ' м2</td><td><b>$' + fmt(u.price) + '</b></td><td>' + fmt(rub) + ' руб.</td><td>$' + fmt(u.price * 0.2) + '</td><td>$' + fmt(u.price * 0.8 / 24) + '/мес</td><td><select class="' + stClass + '" onchange="changeStatus(' + u.id + ', this.value)"><option ' + (u.status === "Свободна" ? "selected" : "") + '>Свободна</option><option ' + (u.status === "Резерв" ? "selected" : "") + '>Резерв</option><option ' + (u.status === "Продана" ? "selected" : "") + '>Продана</option></select></td><td><input id="cn-' + u.id + '" placeholder="Имя" style="width:85px;padding:5px"> <button class="btn" onclick="downloadPDF(' + u.id + ')">PDF</button></td><td><button onclick="delUnit(' + u.id + ')">X</button></td>';
    tbody.appendChild(tr);
  });
}

function downloadPDF(id) {
  var u = units.find(function(x) { return x.id === id; });
  var cn = document.getElementById("cn-" + id).value.trim();
  var rub = (u.price * rates.usdBuy) / rates.rubSell;
  var logoHtml = logoData ? '<img src="' + logoData + '">' : '';
  document.getElementById("pdf-content").innerHTML = '<div class="pdf-head">' + logoHtml + '<div><div style="font-size:22px;font-weight:bold">FIRDUS PRIME RESIDENCE</div><div style="color:#B8934A;font-size:12px;font-weight:bold;margin-top:4px">ОФИЦИАЛЬНЫЙ ПРЕДСТАВИТЕЛЬ В РОССИИ | КОМИССИЯ 0%</div><div style="color:#cbd5e1;font-size:11px;margin-top:6px">Расчёт от ' + new Date().toLocaleDateString("ru-RU") + '</div></div></div><div class="pdf-body"><h2 style="margin-top:0;font-size:18px">Коммерческое предложение' + (cn ? ' для ' + cn : '') + '</h2><div class="pdf-box"><div style="font-size:15px;font-weight:bold;margin-bottom:6px">Корпус: ' + u.lot + ' | Квартира: ' + u.code + ' | Статус: ' + u.status + '</div><div style="color:#475569;font-size:13px">Комнат: ' + u.rooms + ' • Этаж: ' + u.floor + ' • Площадь: ' + u.area + ' м2</div></div><h3 style="font-size:15px">1. Стоимость объекта</h3><div class="pdf-price-box"><div style="display:flex;justify-content:space-between"><span style="font-size:22px;font-weight:bold">$' + fmt(u.price) + ' USD</span><span style="font-size:19px;font-weight:bold;color:#B8934A">≈ ' + fmt(rub) + ' руб.</span></div><div style="font-size:11px;color:#64748b;margin-top:8px">Курс Ameriabank: 1 USD = ' + rates.usdBuy + ' AMD / 1 RUB = ' + rates.rubSell + ' AMD</div></div><h3 style="font-size:15px">2. Беспроцентная рассрочка 20 / 80 на 24 месяца (0%)</h3><div class="pdf-box"><div class="pdf-row"><span>Первоначальный взнос (20%):</span><b>$' + fmt(u.price * 0.2) + ' (≈ ' + fmt(rub * 0.2) + ' руб.)</b></div><div class="pdf-row"><span>Остаток 80% (на 24 мес., 0%):</span><b>$' + fmt(u.price * 0.8) + ' (≈ ' + fmt(rub * 0.8) + ' руб.)</b></div><div class="pdf-row"><span>Ежемесячный платёж (24 мес.):</span><b>$' + fmt(u.price * 0.8 / 24) + '/мес. (≈ ' + fmt(rub * 0.8 / 24) + ' руб.)</b></div><div class="pdf-row" style="border:none"><span>Ежеквартальный платёж (8 кв.):</span><b>$' + fmt(u.price * 0.8 / 8) + '/кв. (≈ ' + fmt(rub * 0.8 / 8) + ' руб.)</b></div></div><div style="font-size:12.5px;color:#334155;line-height:1.6">• Действуют индивидуальные <b>СКИДКИ</b> при ПВ более 20% и сроке менее 24 мес.<br>• Персональное согласование оплаты из РФ. Комиссия 0%.</div></div><div class="pdf-foot"><div><b>Официальный представитель в РФ:</b> Telegram @Yerevan_Dom | Канал @Firdus_Prime_Yerevan</div><div style="color:#B8934A;margin-top:4px">Тел. РФ: +7 985 784 5692 • Тел. Армения: +374 41 451 702 • firdusresidence.am</div></div>';
  html2pdf().set({ margin: 0, filename: "Firdus_" + u.code + ".pdf", image: { type: "jpeg", quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: "pt", format: "a4", orientation: "portrait" } }).from(document.getElementById("pdf-content")).save();
}

renderTable();
