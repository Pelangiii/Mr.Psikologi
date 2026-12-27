(function (App) {
  "use strict";

  const { CONFIG, audio, confetti } = App;
  const { playSoftTap, playSuccessChord } = audio;
  const { emitParticles, launchConfetti } = confetti;

  const bouquetSvg = document.getElementById("bouquetSvg");
  const bouquetStems = document.getElementById("bouquetStems");
  const bouquetBlooms = document.getElementById("bouquetBlooms");
  const bouquetEmptyHint = document.getElementById("bouquetEmptyHint");
  const bloomCountLabel = document.getElementById("bloomCountLabel");
  const flowerPaletteEl = document.getElementById("flowerPalette");
  const bouquetNote = document.getElementById("bouquetNote");

  // Navy Study inspired paper wraps
  const WRAP_STYLES = {
    pale: {
      backL: "#D5E0EC",
      backR: "#C3D2E3",
      backC: "#E8EEF4",
      frontL: "#F3F7FB",
      frontR: "#DCE6F0",
      ribbonA: "#162848",
      ribbonB: "#3A6090"
    },
    navy: {
      backL: "#11203B",
      backR: "#0A1020",
      backC: "#162848",
      frontL: "#1E3660",
      frontR: "#132340",
      ribbonA: "#90A8C0",
      ribbonB: "#E8EEF4"
    },
    steel: {
      backL: "#2E4F79",
      backR: "#243F63",
      backC: "#3A6090",
      frontL: "#4872A6",
      frontR: "#345785",
      ribbonA: "#0A1020",
      ribbonB: "#E8EEF4"
    }
  };

  const FLOWER_TYPES = [
    {
      id: "rose",
      name: "Rose",
      svg:
        '<circle cx="0" cy="0" r="18" fill="#631125" />' +
        '<circle cx="-6" cy="-4" r="11" fill="#821933" />' +
        '<circle cx="6" cy="-3" r="11" fill="#8D1E3A" />' +
        '<circle cx="0" cy="5" r="11" fill="#73152C" />' +
        '<circle cx="0" cy="-1" r="8" fill="#A62A49" />' +
        '<path d="M -4 -1 C -4 -5, 4 -5, 4 -1 C 4 3, -2 4, -3 1" fill="none" stroke="#F6CCD6" stroke-width="1.4" stroke-linecap="round" opacity="0.7" />'
    },
    {
      id: "sunflower",
      name: "Sun",
      svg:
        '<g fill="#F4BE4A">' +
        '  <ellipse cx="0" cy="-15" rx="4.5" ry="9" />' +
        '  <ellipse cx="0" cy="15" rx="4.5" ry="9" />' +
        '  <ellipse cx="-15" cy="0" rx="9" ry="4.5" />' +
        '  <ellipse cx="15" cy="0" rx="9" ry="4.5" />' +
        '  <ellipse cx="-11" cy="-11" rx="4.5" ry="9" transform="rotate(-45 -11 -11)" />' +
        '  <ellipse cx="11" cy="-11" rx="4.5" ry="9" transform="rotate(45 11 -11)" />' +
        '  <ellipse cx="-11" cy="11" rx="4.5" ry="9" transform="rotate(45 -11 11)" />' +
        '  <ellipse cx="11" cy="11" rx="4.5" ry="9" transform="rotate(-45 11 11)" />' +
        "</g>" +
        '<circle cx="0" cy="0" r="9.5" fill="#4A2E1B" />' +
        '<circle cx="-2" cy="-2" r="2" fill="#785035" opacity="0.65" />' +
        '<circle cx="3" cy="2" r="1.8" fill="#785035" opacity="0.65" />'
    },
    {
      id: "hydrangea",
      name: "Blue",
      svg:
        "<g>" +
        '  <circle cx="-8" cy="-6" r="8" fill="#3A6090" />' +
        '  <circle cx="8" cy="-6" r="8" fill="#5D82AE" />' +
        '  <circle cx="-9" cy="6" r="7.5" fill="#2E4E78" />' +
        '  <circle cx="9" cy="6" r="7.5" fill="#4D729E" />' +
        '  <circle cx="0" cy="-10" r="8" fill="#90A8C0" />' +
        '  <circle cx="0" cy="2" r="8.5" fill="#6F90B4" />' +
        '  <circle cx="-4" cy="-3" r="1.8" fill="#E8EEF4" />' +
        '  <circle cx="5" cy="-4" r="1.8" fill="#E8EEF4" />' +
        '  <circle cx="0" cy="4" r="1.8" fill="#E8EEF4" />' +
        "</g>"
    },
    {
      id: "tulip",
      name: "Tulip",
      svg:
        '<path d="M -12 2 C -14 -12, -4 -18, 0 -8 C 4 -18, 14 -12, 12 2 C 12 13, 6 17, 0 17 C -6 17, -12 13, -12 2 Z" fill="#E8EEF4" stroke="#B7C8DB" stroke-width="1" />' +
        '<path d="M -6 16 C -11 5, -6 -10, 0 -17 C 6 -10, 11 5, 6 16 Z" fill="#FFFFFF" stroke="#CFDCEB" stroke-width="0.9" />'
    },
    {
      id: "peony",
      name: "Peony",
      svg:
        '<circle cx="0" cy="0" r="17" fill="#D97490" />' +
        '<circle cx="-7" cy="-5" r="9.5" fill="#EA8FA8" />' +
        '<circle cx="7" cy="-4" r="9.5" fill="#F09CB3" />' +
        '<circle cx="0" cy="6" r="10" fill="#E3829D" />' +
        '<circle cx="-4" cy="1" r="7.5" fill="#F6B5C6" />' +
        '<circle cx="4" cy="0" r="7.5" fill="#FAD0DC" />' +
        '<circle cx="0" cy="-1" r="4" fill="#FFE8A3" />'
    },
    {
      id: "lavender",
      name: "Lav",
      svg:
        '<line x1="0" y1="16" x2="0" y2="-18" stroke="#5A836E" stroke-width="2.2" stroke-linecap="round" />' +
        '<ellipse cx="-4" cy="4" rx="4" ry="5.5" transform="rotate(-25 -4 4)" fill="#8E75C4" />' +
        '<ellipse cx="4" cy="2" rx="4" ry="5.5" transform="rotate(25 4 2)" fill="#9E86D1" />' +
        '<ellipse cx="-4" cy="-5" rx="3.8" ry="5.2" transform="rotate(-20 -4 -5)" fill="#A993DB" />' +
        '<ellipse cx="4" cy="-7" rx="3.8" ry="5.2" transform="rotate(20 4 -7)" fill="#B8A3E6" />' +
        '<ellipse cx="0" cy="-14" rx="3.8" ry="6" fill="#C7B6F0" />'
    }
  ];

  const BOUQUET_SLOTS = [
    { x: 160, y: 118, rot: 0, s: 1.08 },
    { x: 124, y: 128, rot: -18, s: 1.0 },
    { x: 196, y: 128, rot: 18, s: 1.0 },
    { x: 142, y: 92, rot: -9, s: 0.96 },
    { x: 178, y: 92, rot: 9, s: 0.96 },
    { x: 98, y: 110, rot: -28, s: 0.92 },
    { x: 222, y: 110, rot: 28, s: 0.92 },
    { x: 160, y: 74, rot: 0, s: 0.9 },
    { x: 160, y: 148, rot: 4, s: 0.95 }
  ];

  let bouquetItems = [];

  function applyWrapStyle(key) {
    const w = WRAP_STYLES[key] || WRAP_STYLES.pale;
    document.getElementById("wrapBackLeft").setAttribute("fill", w.backL);
    document.getElementById("wrapBackRight").setAttribute("fill", w.backR);
    document.getElementById("wrapBackCenter").setAttribute("fill", w.backC);
    document.getElementById("wrapFrontLeft").setAttribute("fill", w.frontL);
    document.getElementById("wrapFrontRight").setAttribute("fill", w.frontR);

    const rib = document.getElementById("bouquetRibbon");
    const paths = rib.querySelectorAll("path");
    if (paths[0]) paths[0].setAttribute("fill", w.ribbonA);
    if (paths[1]) paths[1].setAttribute("fill", w.ribbonB);
    if (paths[2]) paths[2].setAttribute("fill", w.ribbonA);
    if (paths[3]) paths[3].setAttribute("fill", w.ribbonB);
    const knot = rib.querySelector("circle");
    if (knot) knot.setAttribute("fill", w.ribbonB);
  }

  function renderBouquet() {
    bouquetStems.innerHTML = "";
    bouquetBlooms.innerHTML = "";
    bouquetEmptyHint.style.display = bouquetItems.length === 0 ? "block" : "none";
    bloomCountLabel.textContent = bouquetItems.length + " / " + BOUQUET_SLOTS.length + " BLOOMS";

    bouquetItems.forEach((flowerId, idx) => {
      const slot = BOUQUET_SLOTS[idx];
      const flower = FLOWER_TYPES.find((f) => f.id === flowerId);
      if (!slot || !flower) return;

      const stem = document.createElementNS("http://www.w3.org/2000/svg", "path");
      stem.setAttribute(
        "d",
        "M 160 212 Q " +
          (160 + slot.x) / 2 +
          " " +
          ((212 + slot.y) / 2 + 12) +
          ", " +
          slot.x +
          " " +
          (slot.y + 8)
      );
      stem.setAttribute("fill", "none");
      stem.setAttribute("stroke", "#4C7761");
      stem.setAttribute("stroke-width", "3.4");
      stem.setAttribute("stroke-linecap", "round");
      bouquetStems.appendChild(stem);

      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "bloom-node");
      g.innerHTML =
        '<g transform="translate(' +
        slot.x +
        ", " +
        slot.y +
        ") rotate(" +
        slot.rot +
        ") scale(" +
        slot.s +
        ')">' +
        flower.svg +
        "</g>";
      bouquetBlooms.appendChild(g);
    });
  }

  function addFlowerToBouquet(flowerId) {
    if (bouquetItems.length >= BOUQUET_SLOTS.length) {
      bouquetNote.textContent = "Bouquet is full! Hit Save PNG or Clear to start fresh.";
      playSoftTap(320);
      return;
    }
    bouquetItems.push(flowerId);
    renderBouquet();
    playSoftTap(520 + bouquetItems.length * 38);
    bouquetNote.textContent =
      bouquetItems.length === BOUQUET_SLOTS.length
        ? "Full bouquet ready! Tap Save PNG to keep it."
        : "";
    if (bouquetItems.length === BOUQUET_SLOTS.length) {
      playSuccessChord();
      const r = bouquetSvg.getBoundingClientRect();
      emitParticles(r.left + r.width / 2, r.top + r.height * 0.4, 34, Math.PI * 1.8, -Math.PI / 2, 3.5, 9);
    }
  }

  function buildFlowerPalette() {
    flowerPaletteEl.innerHTML = "";
    FLOWER_TYPES.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flower-pick-btn";
      btn.innerHTML =
        '<svg viewBox="-24 -24 48 48" aria-hidden="true">' + f.svg + "</svg>" + "<span>" + f.name + "</span>";
      btn.addEventListener("click", () => addFlowerToBouquet(f.id));
      flowerPaletteEl.appendChild(btn);
    });
  }

  function saveBouquetPng() {
    if (bouquetItems.length === 0) {
      bouquetNote.textContent = "Add at least one flower first!";
      playSoftTap(320);
      return;
    }
    const clone = bouquetSvg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "640");
    clone.setAttribute("height", "560");
    const xml = new XMLSerializer().serializeToString(clone);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 760;
      c.height = 880;
      const ctx = c.getContext("2d");

      ctx.fillStyle = "#0A1020";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = "#90A8C0";
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, c.width - 40, c.height - 40);

      ctx.drawImage(img, 60, 70, 640, 560);

      ctx.fillStyle = "#E8EEF4";
      ctx.textAlign = "center";
      ctx.font = "italic 46px Georgia, serif";
      ctx.fillText("Happy " + CONFIG.age + "th, " + CONFIG.recipientName, c.width / 2, 720);

      ctx.fillStyle = "#90A8C0";
      ctx.font = "700 18px 'Space Mono', monospace";
      ctx.fillText(
        "CUSTOM BIRTHDAY BOUQUET · " + CONFIG.dateShort + " · FROM " + CONFIG.senderName.toUpperCase(),
        c.width / 2,
        764
      );

      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = "bouquet-20th-mr-psikologi.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      playSuccessChord();
      launchConfetti();
      bouquetNote.textContent = "Saved as bouquet-20th-mr-psikologi.png!";
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  }

  function resetBouquet() {
    bouquetItems = [];
    renderBouquet();
    bouquetNote.textContent = "";
  }

  function initBouquet() {
    document.querySelectorAll("[data-wrap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyWrapStyle(btn.dataset.wrap);
        document.querySelectorAll("[data-wrap]").forEach((b) => b.classList.toggle("active", b === btn));
        playSoftTap(540);
      });
    });

    document.getElementById("bouquetUndoBtn").addEventListener("click", () => {
      if (!bouquetItems.length) return;
      bouquetItems.pop();
      renderBouquet();
      bouquetNote.textContent = "";
      playSoftTap(400);
    });

    document.getElementById("bouquetClearBtn").addEventListener("click", () => {
      resetBouquet();
      playSoftTap(360);
    });

    document.getElementById("bouquetSurpriseBtn").addEventListener("click", () => {
      bouquetItems = ["hydrangea", "tulip", "rose", "peony", "hydrangea", "lavender", "sunflower"];
      renderBouquet();
      playSuccessChord();
      bouquetNote.textContent = "Surprise bouquet arranged! Add more or tap Save PNG.";
      const r = bouquetSvg.getBoundingClientRect();
      emitParticles(r.left + r.width / 2, r.top + r.height * 0.4, 28, Math.PI * 1.8, -Math.PI / 2, 3, 8);
    });

    document.getElementById("bouquetSaveBtn").addEventListener("click", saveBouquetPng);

    buildFlowerPalette();
    applyWrapStyle("pale");
    renderBouquet();
  }

  App.bouquet = {
    init: initBouquet,
    reset: resetBouquet
  };
})((window.BdayApp = window.BdayApp || {}));
