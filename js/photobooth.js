(function (App) {
  "use strict";

  const { CONFIG, audio, confetti } = App;
  const { playSoftTap, playShutterSfx, playPrinterMotorSfx, playSuccessChord } = audio;
  const { emitParticles } = confetti;

  const machineLed = document.getElementById("machineLed");
  const machineModeLabel = document.getElementById("machineModeLabel");
  const viewfinderWrap = document.getElementById("viewfinderWrap");
  const viewfinder = document.getElementById("viewfinder");
  const boothVideo = document.getElementById("boothVideo");
  const vfIdle = document.getElementById("vfIdle");
  const vfBadge = document.getElementById("vfBadge");
  const vfBadgeText = document.getElementById("vfBadgeText");
  const shotPipsWrap = document.getElementById("shotPips");
  const shotPipEls = Array.from(document.querySelectorAll(".shot-pip"));
  const countdownOverlay = document.getElementById("countdownOverlay");
  const shutterFlash = document.getElementById("shutterFlash");
  const boothIdleActions = document.getElementById("boothIdleActions");
  const boothLiveActions = document.getElementById("boothLiveActions");
  const dispenserView = document.getElementById("dispenserView");
  const printerStateText = document.getElementById("printerStateText");
  const ticketSheet = document.getElementById("ticketSheet");
  const stripPreviewImg = document.getElementById("stripPreviewImg");
  const postPrintControls = document.getElementById("postPrintControls");
  const boothStatus = document.getElementById("boothStatus");
  const photoUploadInput = document.getElementById("photoUploadInput");

  let camStream = null;
  let boothBusy = false;
  let activeFilter = "color";
  let activeTicketTheme = "navy";
  let capturedFrames = [];
  let latestStripDataUrl = "";
  let printFinishTimer = null;

  // Navy Study ticket themes
  const TICKET_THEMES = {
    navy: {
      outer: "#162848",
      ticket: "#F4F7FB",
      ink: "#162848",
      sub: "#3A6090",
      brand: "#E8EEF4",
      heart: "#5B8EC9",
      frameBorder: "#CFDCEB"
    },
    midnight: {
      outer: "#0A1020",
      ticket: "#E8EEF4",
      ink: "#0A1020",
      sub: "#3A6090",
      brand: "#E8EEF4",
      heart: "#3A6090",
      frameBorder: "#C3D2E3"
    },
    pale: {
      outer: "#90A8C0",
      ticket: "#FFFFFF",
      ink: "#0A1020",
      sub: "#162848",
      brand: "#0A1020",
      heart: "#3A6090",
      frameBorder: "#D5E0EC"
    }
  };

  function getCanvasFilterString(f) {
    if (f === "bw") return "grayscale(100%) contrast(1.12) brightness(1.02)";
    if (f === "vintage") return "sepia(26%) contrast(1.06) saturate(0.88) brightness(1.02)";
    return "none";
  }

  function setMachineStatus(ledState, label) {
    machineLed.className = ("machine-led " + (ledState || "")).trim();
    machineModeLabel.textContent = label;
  }

  function stopCamera() {
    if (camStream) {
      camStream.getTracks().forEach((t) => t.stop());
      camStream = null;
    }
    boothVideo.srcObject = null;
    boothVideo.classList.remove("live");
    vfIdle.style.display = "flex";
    vfBadge.classList.remove("show");
    shotPipsWrap.classList.remove("show");
    shotPipEls.forEach((p) => p.classList.remove("done"));
    boothLiveActions.style.display = "none";
    boothIdleActions.style.display = "flex";
    if (!dispenserView.classList.contains("show")) setMachineStatus("", "STANDBY");
    boothBusy = false;
  }

  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      boothStatus.textContent = "Camera needs HTTPS or localhost. Use 'Upload 1 to 3 photos' instead!";
      return;
    }
    try {
      boothStatus.textContent = "Opening camera...";
      camStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false
      });
      boothVideo.srcObject = camStream;
      await boothVideo.play();
      boothVideo.classList.add("live");
      vfIdle.style.display = "none";
      vfBadge.classList.add("show");
      vfBadgeText.textContent = "LIVE · " + CONFIG.age + "TH";
      boothIdleActions.style.display = "none";
      boothLiveActions.style.display = "flex";
      setMachineStatus("ready", "CAMERA LIVE");
      boothStatus.textContent = "Ready! Tap 'Take 3-Shot Ticket' to print your strip.";
    } catch (_) {
      stopCamera();
      boothStatus.textContent = "Camera unavailable. Try 'Upload 1 to 3 photos' to print a ticket strip!";
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  async function runCountdown(seconds, prefix) {
    for (let s = seconds; s >= 1; s--) {
      vfBadgeText.textContent = prefix + " · " + s;
      countdownOverlay.textContent = String(s);
      countdownOverlay.classList.add("show");
      playSoftTap(660);
      await sleep(700);
      countdownOverlay.classList.remove("show");
      await sleep(150);
    }
  }

  function triggerFlash() {
    shutterFlash.classList.remove("flash");
    void shutterFlash.offsetWidth;
    shutterFlash.classList.add("flash");
    playShutterSfx();
  }

  function captureVideoFrame() {
    const c = document.createElement("canvas");
    const targetW = 640;
    const targetH = 450;
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext("2d");
    const vw = boothVideo.videoWidth || 640;
    const vh = boothVideo.videoHeight || 480;
    const srcAspect = vw / vh;
    const dstAspect = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;
    if (srcAspect > dstAspect) {
      sw = vh * dstAspect;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / dstAspect;
      sy = (vh - sh) / 2;
    }
    ctx.save();
    ctx.filter = getCanvasFilterString(activeFilter);
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(boothVideo, sx, sy, sw, sh, 0, 0, targetW, targetH);
    ctx.restore();
    return c;
  }

  function drawCoverImageToCanvas(img) {
    const c = document.createElement("canvas");
    const targetW = 640;
    const targetH = 450;
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext("2d");
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const srcAspect = iw / ih;
    const dstAspect = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;
    if (srcAspect > dstAspect) {
      sw = ih * dstAspect;
      sx = (iw - sw) / 2;
    } else {
      sh = iw / dstAspect;
      sy = (ih - sh) / 2;
    }
    ctx.save();
    ctx.filter = getCanvasFilterString(activeFilter);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    ctx.restore();
    return c;
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  function drawBarcode(ctx, x, y, w, h, color) {
    const pattern = "31211321123121113212113121311212211312113211213121211321123121";
    let totalUnits = 0;
    for (let i = 0; i < pattern.length; i++) totalUnits += Number(pattern[i]);
    const unitW = w / totalUnits;
    ctx.fillStyle = color;
    let cursor = x;
    for (let i = 0; i < pattern.length; i++) {
      const bw = Number(pattern[i]) * unitW;
      if (i % 2 === 0) ctx.fillRect(cursor, y, Math.max(1.5, bw - 0.35), h);
      cursor += bw;
    }
  }

  function drawRetroCamera(ctx, cx, cy, ink, heartColor, ticketBg) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);
    ctx.fillStyle = ink;
    fillRoundRect(ctx, -44, -22, 88, 56, 10);
    fillRoundRect(ctx, -22, -31, 30, 12, 4);
    fillRoundRect(ctx, 20, -27, 14, 7, 3);
    ctx.fillStyle = ticketBg;
    ctx.beginPath();
    ctx.arc(28, -9, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ticketBg;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-2, 6, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-2, 6, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = ticketBg;
    ctx.beginPath();
    ctx.arc(-6, 2, 2.4, 0, Math.PI * 2);
    ctx.fill();

    const drawHeart = (hx, hy, size, col) => {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.35);
      ctx.bezierCurveTo(-size, -size * 0.4, -size * 0.55, -size * 1.15, 0, -size * 0.45);
      ctx.bezierCurveTo(size * 0.55, -size * 1.15, size, -size * 0.4, 0, size * 0.35);
      ctx.fill();
      ctx.restore();
    };
    drawHeart(-6, -42, 7.5, heartColor);
    drawHeart(12, -37, 4.8, heartColor);
    drawHeart(-24, -36, 4.2, heartColor);
    ctx.restore();
  }

  async function composeTicketStrip(frames, themeKey) {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_) {
        // Proceed with fallback fonts
      }
    }

    const pal = TICKET_THEMES[themeKey] || TICKET_THEMES.navy;
    const count = frames.length;
    const totalW = 540;
    const padX = 24;
    const ticketX = padX;
    const ticketW = totalW - padX * 2;
    const ticketTop = 44;
    const topStubH = 104;
    const topDashY = ticketTop + topStubH;
    const photoW = 428;
    const photoX = (totalW - photoW) / 2;
    const photoH = count === 1 ? 350 : 300;
    const photoGap = 20;
    const photosStartY = topDashY + 26;
    const photosEndY = photosStartY + count * photoH + (count - 1) * photoGap;
    const botDashY = photosEndY + 26;
    const botStubH = 186;
    const ticketBottom = botDashY + botStubH;
    const ticketH = ticketBottom - ticketTop;
    const totalH = ticketBottom + 28;

    const out = document.createElement("canvas");
    out.width = totalW;
    out.height = totalH;
    const ctx = out.getContext("2d");

    ctx.fillStyle = pal.outer;
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.fillStyle = pal.brand;
    ctx.textAlign = "center";
    ctx.font = "700 13px 'Space Mono', monospace";
    ctx.fillText("B I R T H D A Y  B O O T H  ·  2 0", totalW / 2, 28);

    ctx.fillStyle = pal.ticket;
    fillRoundRect(ctx, ticketX, ticketTop, ticketW, ticketH, 20);
    drawBarcode(ctx, photoX + 4, ticketTop + 20, photoW - 8, 62, pal.ink);

    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.setLineDash([12, 11]);
    ctx.beginPath();
    ctx.moveTo(photoX, topDashY);
    ctx.lineTo(photoX + photoW, topDashY);
    ctx.stroke();

    ctx.setLineDash([]);
    frames.forEach((fCanvas, idx) => {
      const py = photosStartY + idx * (photoH + photoGap);
      ctx.drawImage(fCanvas, 0, 0, fCanvas.width, fCanvas.height, photoX, py, photoW, photoH);
      ctx.strokeStyle = pal.frameBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(photoX, py, photoW, photoH);
    });

    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.setLineDash([12, 11]);
    ctx.beginPath();
    ctx.moveTo(photoX, botDashY);
    ctx.lineTo(photoX + photoW, botDashY);
    ctx.stroke();
    ctx.setLineDash([]);

    drawRetroCamera(ctx, 116, botDashY + 114, pal.ink, pal.heart, pal.ticket);

    ctx.save();
    ctx.translate(328, botDashY + 76);
    ctx.rotate(-0.08);
    ctx.fillStyle = pal.ink;
    ctx.textAlign = "center";
    ctx.font = "400 54px 'Kaushan Script', Georgia, serif";
    ctx.fillText("Special", -18, 0);
    ctx.fillText("Day", 24, 46);
    ctx.restore();

    ctx.fillStyle = pal.sub;
    ctx.textAlign = "center";
    ctx.font = "700 12px 'Space Mono', monospace";
    ctx.fillText(
      "HAPPY " +
        CONFIG.age +
        "TH  ·  " +
        CONFIG.recipientName +
        "  ·  " +
        CONFIG.dateShort +
        "  ·  " +
        CONFIG.senderName.toUpperCase(),
      totalW / 2,
      ticketBottom - 20
    );

    ctx.fillStyle = pal.outer;
    [
      [ticketX, topDashY, 18],
      [ticketX + ticketW, topDashY, 18],
      [ticketX, botDashY, 18],
      [ticketX + ticketW, botDashY, 18],
      [totalW / 2, ticketBottom, 16]
    ].forEach(([nx, ny, nr]) => {
      ctx.beginPath();
      ctx.arc(nx, ny, nr, 0, Math.PI * 2);
      ctx.fill();
    });

    return out.toDataURL("image/png");
  }

  async function runDispenserPrintAnimation() {
    if (printFinishTimer) clearTimeout(printFinishTimer);
    latestStripDataUrl = await composeTicketStrip(capturedFrames, activeTicketTheme);
    stripPreviewImg.src = latestStripDataUrl;
    viewfinderWrap.style.display = "none";
    dispenserView.classList.add("show");
    postPrintControls.classList.remove("ready");
    printerStateText.textContent = "PRINTING...";
    setMachineStatus("printing", "PRINTING STRIP");
    boothStatus.textContent = "Feeding ticket out of the photobooth...";
    ticketSheet.classList.remove("printing-anim");
    void ticketSheet.offsetWidth;
    ticketSheet.classList.add("printing-anim");
    playPrinterMotorSfx();

    printFinishTimer = window.setTimeout(() => {
      printerStateText.textContent = "READY";
      setMachineStatus("ready", "STRIP PRINTED");
      postPrintControls.classList.add("ready");
      boothStatus.textContent = "Done! Switch ticket color or download PNG.";
      playSuccessChord();
      emitParticles(window.innerWidth * 0.5, window.innerHeight * 0.45, 36, Math.PI * 1.8, -Math.PI / 2, 4, 10);
    }, 2480);
  }

  async function captureSession(totalShots) {
    if (boothBusy || !camStream) return;
    boothBusy = true;
    capturedFrames = [];
    setMachineStatus("printing", "CAPTURING");
    if (totalShots === 3) {
      shotPipsWrap.classList.add("show");
      shotPipEls.forEach((p) => p.classList.remove("done"));
    }
    for (let i = 0; i < totalShots; i++) {
      boothStatus.textContent =
        totalShots > 1 ? "Pose! Shot " + (i + 1) + " of " + totalShots : "Smile! Taking your shot...";
      await runCountdown(3, totalShots > 1 ? "SHOT " + (i + 1) + "/" + totalShots : "SNAP");
      if (!camStream) {
        boothBusy = false;
        return;
      }
      triggerFlash();
      capturedFrames.push(captureVideoFrame());
      if (shotPipEls[i]) shotPipEls[i].classList.add("done");
      if (i < totalShots - 1) await sleep(520);
    }
    stopCamera();
    await runDispenserPrintAnimation();
    boothBusy = false;
  }

  function resetPhotobooth() {
    if (printFinishTimer) clearTimeout(printFinishTimer);
    dispenserView.classList.remove("show");
    postPrintControls.classList.remove("ready");
    viewfinderWrap.style.display = "flex";
    setMachineStatus("", "STANDBY");
    boothStatus.textContent = "";
  }

  function initPhotobooth() {
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        viewfinder.className = "viewfinder filter-" + activeFilter;
        document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        playSoftTap(540);
      });
    });

    document.querySelectorAll("[data-ticket]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        activeTicketTheme = btn.dataset.ticket;
        document.querySelectorAll("[data-ticket]").forEach((b) => b.classList.toggle("active", b === btn));
        if (capturedFrames.length) {
          latestStripDataUrl = await composeTicketStrip(capturedFrames, activeTicketTheme);
          stripPreviewImg.src = latestStripDataUrl;
        }
        playSoftTap(580);
      });
    });

    document.getElementById("openCamBtn").addEventListener("click", openCamera);
    document.getElementById("stopCamBtn").addEventListener("click", () => {
      stopCamera();
      boothStatus.textContent = "";
    });
    document.getElementById("snapStripBtn").addEventListener("click", () => captureSession(3));
    document.getElementById("snapSingleBtn").addEventListener("click", () => captureSession(1));
    document.getElementById("uploadPhotoBtn").addEventListener("click", () => {
      photoUploadInput.value = "";
      photoUploadInput.click();
    });

    photoUploadInput.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 3);
      if (!files.length) return;
      boothStatus.textContent = "Loading photos into photobooth...";
      const loaded = await Promise.all(
        files.map(
          (file) =>
            new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = () => {
                const img = new Image();
                img.onload = () => resolve(drawCoverImageToCanvas(img));
                img.onerror = () => resolve(null);
                img.src = reader.result;
              };
              reader.onerror = () => resolve(null);
              reader.readAsDataURL(file);
            })
        )
      );
      capturedFrames = loaded.filter(Boolean);
      if (capturedFrames.length) {
        stopCamera();
        await runDispenserPrintAnimation();
      } else {
        boothStatus.textContent = "Could not load selected image.";
      }
    });

    document.getElementById("downloadStripBtn").addEventListener("click", () => {
      if (!latestStripDataUrl) return;
      const a = document.createElement("a");
      a.href = latestStripDataUrl;
      a.download = "special-day-20th-mr-psikologi.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      playSoftTap(720);
      boothStatus.textContent = "Saved as special-day-20th-mr-psikologi.png!";
    });

    document.getElementById("retakeBtn").addEventListener("click", () => {
      resetPhotobooth();
      playSoftTap(460);
    });
  }

  App.photobooth = {
    init: initPhotobooth,
    stopCamera,
    reset: resetPhotobooth
  };
})((window.BdayApp = window.BdayApp || {}));
