(function (App) {
  "use strict";

  const { CONFIG, audio, confetti } = App;
  const { initWebAudio, playBlowSfx, playSuccessChord } = audio;
  const { emitParticles, launchConfetti } = confetti;

  const candleEls = Array.from(document.querySelectorAll(".candle-group"));
  const candleStates = new Array(candleEls.length).fill(true);
  let blowStep = 0;
  let allOutTriggered = false;
  let pendingTimers = [];

  const cakeTitle = document.getElementById("cakeTitle");
  const cakeHint = document.getElementById("cakeHint");
  const candlePill = document.getElementById("candlePill");
  const cakeAmbient = document.getElementById("cakeAmbient");
  const blowAllBtn = document.getElementById("blowAllBtn");
  const micBtn = document.getElementById("micBtn");
  const relightBtn = document.getElementById("relightBtn");
  const afterCakeBtn = document.getElementById("afterCakeBtn");
  const micStatus = document.getElementById("micStatus");

  let micStream = null;
  let micAnalyser = null;
  let micRaf = null;
  let lastMicBlow = 0;

  function updateCakeUI() {
    const lit = candleStates.filter(Boolean).length;
    cakeAmbient.style.opacity = String(0.14 + (lit / candleStates.length) * 0.86);

    if (lit > 0) {
      candlePill.textContent = lit + " " + (lit === 1 ? "candle" : "candles") + " lit";
      cakeTitle.textContent = "Blow out the candles.";
      blowAllBtn.style.display = "inline-flex";
      micBtn.style.display = "inline-flex";
      relightBtn.style.display = lit < candleStates.length ? "inline-flex" : "none";
      afterCakeBtn.style.display = "none";
    } else {
      candlePill.textContent = "All candles out";
      cakeTitle.textContent = "Happy " + CONFIG.age + "th, " + CONFIG.recipientName;
      cakeHint.textContent = "Wish locked in. Ready to keep going?";
      blowAllBtn.style.display = "none";
      micBtn.style.display = "none";
      relightBtn.style.display = "inline-flex";
      afterCakeBtn.style.display = "inline-flex";
    }
  }

  function stopMic() {
    if (micRaf) {
      cancelAnimationFrame(micRaf);
      micRaf = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    micAnalyser = null;
    micBtn.classList.remove("listening");
    micBtn.textContent = "Use mic";
    document.documentElement.style.setProperty("--wind-tilt", "0deg");
  }

  function extinguishCandle(idx) {
    if (!candleStates[idx]) return;
    const el = candleEls.find((n) => Number(n.dataset.candle) === idx);
    if (!el) return;

    candleStates[idx] = false;
    el.classList.add("blown");
    el.classList.remove("just-blown");
    void el.getBoundingClientRect();
    el.classList.add("just-blown");

    playBlowSfx(blowStep++);
    const rect = el.getBoundingClientRect();
    emitParticles(rect.left + rect.width / 2, rect.top + 18, 16, Math.PI * 1.4, -Math.PI / 2, 2.8, 7);
    updateCakeUI();

    if (candleStates.every((v) => !v) && !allOutTriggered) {
      allOutTriggered = true;
      stopMic();
      pendingTimers.push(
        window.setTimeout(() => {
          playSuccessChord();
          launchConfetti();
        }, 250)
      );
    }
  }

  function blowAll() {
    const remaining = candleStates.map((lit, i) => (lit ? i : -1)).filter((i) => i !== -1);
    if (!remaining.length) return;
    document.documentElement.style.setProperty("--wind-tilt", "15deg");
    remaining.forEach((idx, order) => {
      pendingTimers.push(window.setTimeout(() => extinguishCandle(idx), order * 125));
    });
    pendingTimers.push(
      window.setTimeout(
        () => document.documentElement.style.setProperty("--wind-tilt", "0deg"),
        remaining.length * 125 + 240
      )
    );
  }

  function relightAll() {
    pendingTimers.forEach((t) => clearTimeout(t));
    pendingTimers = [];
    candleStates.fill(true);
    blowStep = 0;
    allOutTriggered = false;
    candleEls.forEach((el) => el.classList.remove("blown", "just-blown"));
    cakeHint.textContent = "Tap each flame, press the button, or blow into your mic.";
    micStatus.textContent = "";
    updateCakeUI();
  }

  async function toggleMic() {
    if (micStream) {
      stopMic();
      micStatus.textContent = "";
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micStatus.textContent =
        "Mic works over HTTPS or localhost. Tap the candles or press the button instead.";
      return;
    }

    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = initWebAudio();
      const src = ctx.createMediaStreamSource(micStream);
      micAnalyser = ctx.createAnalyser();
      micAnalyser.fftSize = 256;
      src.connect(micAnalyser);

      micBtn.classList.add("listening");
      micBtn.textContent = "Listening...";
      micStatus.textContent = "Blow gently toward your microphone.";

      const data = new Uint8Array(micAnalyser.frequencyBinCount);
      const loop = () => {
        if (!micAnalyser) return;
        micAnalyser.getByteFrequencyData(data);
        let sum = 0;
        const bins = Math.min(36, data.length);
        for (let i = 0; i < bins; i++) sum += data[i];
        const avg = sum / bins;
        const tilt = Math.min(20, Math.max(0, (avg - 24) * 0.42)).toFixed(1);
        document.documentElement.style.setProperty("--wind-tilt", tilt + "deg");

        const now = performance.now();
        if (avg > 54 && now - lastMicBlow > 300) {
          const next = candleStates.findIndex(Boolean);
          if (next !== -1) {
            lastMicBlow = now;
            extinguishCandle(next);
          }
        }
        if (candleStates.some(Boolean)) {
          micRaf = requestAnimationFrame(loop);
        } else {
          stopMic();
          micStatus.textContent = "";
        }
      };
      micRaf = requestAnimationFrame(loop);
    } catch (_) {
      stopMic();
      micStatus.textContent = "Mic permission denied. Tap the candles or press the button.";
    }
  }

  function initCake() {
    candleEls.forEach((el) => {
      const idx = Number(el.dataset.candle);
      el.addEventListener("click", () => extinguishCandle(idx));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          extinguishCandle(idx);
        }
      });
    });

    blowAllBtn.addEventListener("click", blowAll);
    micBtn.addEventListener("click", toggleMic);
    relightBtn.addEventListener("click", relightAll);
    updateCakeUI();
  }

  App.cake = {
    init: initCake,
    relightAll,
    stopMic
  };
})((window.BdayApp = window.BdayApp || {}));
