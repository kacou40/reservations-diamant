// -----------------------------
//  SHA-256 (fonction asynchrone)
// -----------------------------
async function sha256(str) {
  const enc = new TextEncoder().encode(str);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// -----------------------------
//  HASHES FOURNIS
// -----------------------------
const HASH_READ =
  "971936e51c91835ec0cb97354f56c35ff42e5f17356e270fad8772e29c5f54ac";
const HASH_WRITE =
  "c4ddc687c66de374b6bd3e0d3c25b50dd706ec09c7feb33cc07733e1eea24511";

// Chargement initial
let accessMode = "read"; // read ou write

function disableWriteMode() {
  document.querySelectorAll(".day").forEach((c) => {
    c.onclick = null;
  });

  document.getElementById("btnSave").disabled = true;
  document.getElementById("btnDelete").disabled = true;
}

function enableWriteMode() {
  document.querySelectorAll(".day").forEach((c) => {
    c.onclick = openPopup;
  });

  document.getElementById("btnSave").disabled = false;
  document.getElementById("btnDelete").disabled = false;
}

let reservations = JSON.parse(localStorage.getItem("reservations") || "{}");

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

const calendar = document.getElementById("calendar");
const popup = document.getElementById("popup");

const inpSkipper = document.getElementById("inpSkipper");
const inpEquip = document.getElementById("inpEquip");
const inpStart = document.getElementById("inpStart");
const inpEnd = document.getElementById("inpEnd");
const counter = document.getElementById("counter");

let selectedDate = null;
const loginScreen = document.getElementById("loginScreen");
const loginPass = document.getElementById("loginPass");
const loginMsg = document.getElementById("loginMsg");

// --------------------------------------------------------
// TOGGLE EYE (toujours en dehors du btnLogin)
// --------------------------------------------------------
document.getElementById("togglePass").onclick = () => {
  const inp = document.getElementById("loginPass");
  inp.type = inp.type === "password" ? "text" : "password";
};

// --------------------------------------------------------
// LOGIN AVEC HASH
// --------------------------------------------------------
document.getElementById("btnLogin").onclick = async () => {
  const pass = loginPass.value.trim();
  const hash = await sha256(pass);

  if (hash === HASH_READ) {
    accessMode = "read";
    loginScreen.style.display = "none";
    generateCalendar();
    setTimeout(disableWriteMode, 100);
  } else if (hash === HASH_WRITE) {
    accessMode = "write";
    loginScreen.style.display = "none";
    generateCalendar();
    setTimeout(enableWriteMode, 100);
  } else {
    loginMsg.textContent = "Mot de passe incorrect";
  }
};

// --------------------------------------------------------
// WARNING 5 EQUIPIERS
// --------------------------------------------------------
function updateEquipWarning() {
  const value = inpEquip.value.trim();

  const list =
    value === ""
      ? []
      : value
          .split(",")
          .map((e) => e.trim())
          .filter((e) => e !== "");

  if (list.length > 5) {
    counter.innerHTML = `
      <span style="color: orange; font-weight:bold;">⚠️ Attention : 5 équipiers maximum</span>
    `;
    return false;
  }

  counter.textContent = list.length + " équipier(s)";
  return true;
}

inpEquip.addEventListener("input", updateEquipWarning);

// --------------------------------------------------------
//  GENERATION DU CALENDRIER
// --------------------------------------------------------
function generateCalendar() {
  calendar.innerHTML = "";

  const date = new Date(currentYear, currentMonth, 1);
  const monthName = date.toLocaleString("fr-FR", { month: "long" });
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDay = date.getDay();

  document.getElementById("monthYear").textContent =
    monthName.charAt(0).toUpperCase() + monthName.slice(1) + " " + currentYear;

  for (let i = 0; i < (firstDay === 0 ? 6 : firstDay - 1); i++) {
    const empty = document.createElement("div");
    empty.className = "day empty";
    calendar.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${currentYear}-${String(currentMonth + 1).padStart(
      2,
      "0"
    )}-${String(d).padStart(2, "0")}`;

    const cell = document.createElement("div");
    cell.className = "day";
    cell.dataset.date = key;
    cell.innerHTML = `<div class="num">${d}</div><div class="info"></div>`;

    const data = reservations[key];

    if (data) {
      const equipiers = Array.isArray(data.equipiers) ? data.equipiers : [];
      const total = (data.skipper ? 1 : 0) + equipiers.length;

      const info = cell.querySelector(".info");

      info.innerHTML =
        `<span style='color:red;font-weight:bold;'>Skipper :</span> ${
          data.skipper || "<i>Aucun</i>"
        }<br>` +
        `<span style='color:#007bff;font-weight:bold;'>Équipage :</span> ${equipiers.join(
          ", "
        )}`;

      const badge = document.createElement("div");
      badge.className = "counter";
      badge.textContent = `${Math.min(total, 6)}/6`;
      cell.appendChild(badge);

      if (!data.skipper) {
        const warn = document.createElement("div");
        warn.className = "warning-icon";
        warn.textContent = "⚠️";
        cell.appendChild(warn);
      }

      if (total >= 6) cell.classList.add("red");
      else if (total > 0) cell.classList.add("orange");
    } else {
      cell.classList.add("green");
    }

    cell.onclick = openPopup;
    calendar.appendChild(cell);
  }

  if (accessMode === "read") disableWriteMode();
  else enableWriteMode();
}

// --------------------------------------------------------
// OUVERTURE POPUP
// --------------------------------------------------------
function openPopup(e) {
  selectedDate = e.currentTarget.dataset.date;
  const data = reservations[selectedDate];

  inpSkipper.value = data ? data.skipper : "";
  inpEquip.value = data ? data.equipiers.join(", ") : "";
  inpStart.value = data ? data.start : selectedDate;
  inpEnd.value = data ? data.end : selectedDate;

  updateEquipWarning();

  popup.style.display = "block";
}

// --------------------------------------------------------
// SAUVEGARDE PLAGE COMPLETE
// --------------------------------------------------------
document.getElementById("btnSave").onclick = () => {
  if (!updateEquipWarning()) return;

  const start = new Date(inpStart.value);
  const end = new Date(inpEnd.value);

  const skipper = inpSkipper.value.trim();
  const equipArray =
    inpEquip.value.trim() === ""
      ? []
      : inpEquip.value
          .split(",")
          .map((e) => e.trim())
          .filter((e) => e);

  let d = new Date(start);

  while (d <= end) {
    const key = d.toISOString().split("T")[0];

    reservations[key] = {
      skipper,
      equipiers: equipArray,
      start: inpStart.value,
      end: inpEnd.value,
    };

    if (!skipper) {
      reservations[key].skipper = "";
    }

    d.setDate(d.getDate() + 1);
  }

  localStorage.setItem("reservations", JSON.stringify(reservations));
  popup.style.display = "none";
  generateCalendar();
};

// --------------------------------------------------------
// SUPPRESSION PLAGE COMPLETE
// --------------------------------------------------------
document.getElementById("btnDelete").onclick = () => {
  const start = new Date(inpStart.value);
  const end = new Date(inpEnd.value);

  let d = new Date(start);

  while (d <= end) {
    const key = d.toISOString().split("T")[0];
    delete reservations[key];
    d.setDate(d.getDate() + 1);
  }

  localStorage.setItem("reservations", JSON.stringify(reservations));
  popup.style.display = "none";
  generateCalendar();
};

document.getElementById("btnCancel").onclick = () => {
  popup.style.display = "none";
};

// --------------------------------------------------------
// NAVIGATION
// --------------------------------------------------------
document.getElementById("nextMonth").onclick = () => {
  currentMonth++;
  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  }
  generateCalendar();
};

document.getElementById("prevMonth").onclick = () => {
  currentMonth--;
  if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }
  generateCalendar();
};

// --------------------------------------------------------
// EXPORT CSV
// --------------------------------------------------------
document.getElementById("btnCSV")?.addEventListener("click", () => {
  const rows = [];
  rows.push("date;skipper;equipage;nb_jours;start;end");

  Object.keys(reservations)
    .sort()
    .forEach((key) => {
      const r = reservations[key];
      const nb = 1 + r.equipiers.length;

      rows.push(
        `${key};${r.skipper};${r.equipiers.join(", ")};${nb};${r.start};${
          r.end
        }`
      );
    });

  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = "planning_cnp.csv";
  link.click();
});

generateCalendar();

// --------------------------------------------------------
// EXPORT PDF EN TABLEAU
// --------------------------------------------------------
document.getElementById("btnPDFTable").addEventListener("click", () => {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  let y = 40;

  pdf.setFontSize(16);
  pdf.text("Planning des réservations", 40, y);
  y += 20;

  pdf.setFontSize(12);
  pdf.text("Date", 40, y);
  pdf.text("Skipper", 180, y);
  pdf.text("Équipiers", 300, y);
  y += 10;

  pdf.setLineWidth(0.6);
  pdf.line(40, y, 550, y);
  y += 15;

  const data = JSON.parse(localStorage.getItem("reservations") || "{}");
  const datesTriees = Object.keys(data).sort();

  datesTriees.forEach((date) => {
    const item = data[date] || {};

    let equipiers = "";
    if (Array.isArray(item.equipage)) equipiers = item.equipage.join(", ");
    else if (Array.isArray(item.equipiers))
      equipiers = item.equipiers.join(", ");
    else equipiers = item.equipiers || item.equipage || "";

    const skipper = item.skipper || "";

    pdf.text(date, 40, y);
    pdf.text(skipper, 180, y);
    pdf.text(equipiers, 300, y);

    y += 20;

    if (y > 780) {
      pdf.addPage();
      y = 40;
    }
  });

  pdf.save("planning_tableau.pdf");
});