(function (App) {
  "use strict";

  const { CONFIG, formatTwo, audio, confetti, vinyl, cake, bouquet, photobooth } = App;
  const { unlockSharedAudio, playSoftTap, playSuccessChord } = audio;
  const { resizeCanvas, launchConfetti } = confetti;

  // 1. Hydrate editorial copy from CONFIG
  function fillParagraphs(elId, list) {
    const container = document.getElementById(elId);
    container.innerHTML = "";
    list.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      container.appendChild(p);
    });
  }

  function renderContent() {
    document.title = "Happy " + CONFIG.age + "th, " + CONFIG.recipientName;
    document.getElementById("topMetaText").textContent =
      CONFIG.dateShort + " · " + CONFIG.age + "TH · " + CONFIG.recipientName;
    document.getElementById("coverBadge").textContent = "January 02 · Chapter " + CONFIG.age;
    document.getElementById("coverName").textContent = CONFIG.recipientName;
    document.getElementById("coverSub").textContent = CONFIG.coverSubtitle;
    document.getElementById("coverTagline").textContent = CONFIG.coverTagline;

    document.getElementById("metaDate").textContent = CONFIG.dateLabel;
    document.getElementById("metaAge").textContent = String(CONFIG.age);
    document.getElementById("metaSender").textContent = CONFIG.senderName;

    fillParagraphs("giftBody", CONFIG.giftParagraphs);
    fillParagraphs("onlineBody", CONFIG.onlineParagraphs);
    fillParagraphs("psikologiBody", CONFIG.psikologiParagraphs);
    fillParagraphs("letterBody", CONFIG.letterParagraphs);

    document.getElementById("letterStamp").textContent =
      CONFIG.dateLabel.toUpperCase() + " // " + CONFIG.age;
    document.getElementById("letterSender").textContent = CONFIG.senderName;

    document.getElementById("finaleHeading").textContent = String(CONFIG.age);
    document.getElementById("finaleLine").textContent = CONFIG.finaleLine;
    document.getElementById("finaleCredit").textContent =
      CONFIG.dateShort + " · MADE BY " + CONFIG.senderName.toUpperCase();
  }

  // 2. GPU-safe directional 11-slide navigation
  const stages = Array.from(document.querySelectorAll(".stage"));
  const stepDotsWrap = document.getElementById("stepDots");
  const stepCounter = document.getElementById("stepCounter");
  const progressRail = document.getElementById("progressRail");
  let currentStage = 0;
  let stageCleanupTimer = null;

  const stepDots = stages.map((_, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "step-dot" + (idx === 0 ? " active" : "");
    b.setAttribute("aria-label", "Slide " + (idx + 1));
    b.addEventListener("click", () => goToStage(idx));
    stepDotsWrap.appendChild(b);
    return b;
  });

  function updateProgressVisuals(index) {
    const pct = ((index + 1) / stages.length) * 100;
    progressRail.style.width = pct.toFixed(2) + "%";
    const spotX = 20 + (index / (stages.length - 1)) * 60;
    document.documentElement.style.setProperty("--spot-x", spotX.toFixed(1) + "%");
    stepCounter.textContent = formatTwo(index + 1) + " / " + formatTwo(stages.length);
  }

  function goToStage(index, silent = false) {
    const target = Math.max(0, Math.min(stages.length - 1, index));
    if (target === currentStage) return;

    if (currentStage === 3 && target !== 3) cake.stopMic();
    if (currentStage === 8 && target !== 8) photobooth.stopCamera();

    if (!silent) playSoftTap(target > currentStage ? 520 : 420);

    const forward = target > currentStage;
    const prevEl = stages[currentStage];
    const nextEl = stages[target];

    if (stageCleanupTimer) {
      clearTimeout(stageCleanupTimer);
      stageCleanupTimer = null;
    }

    stages.forEach((el, i) => {
      if (i !== currentStage && i !== target) {
        el.setAttribute("data-state", "hidden");
      }
    });

    nextEl.setAttribute("data-state", forward ? "enter-right" : "enter-left");
    nextEl.scrollTop = 0;
    void nextEl.offsetWidth;

    prevEl.setAttribute("data-state", forward ? "leaving-left" : "leaving-right");
    nextEl.setAttribute("data-state", "active");

    stageCleanupTimer = window.setTimeout(() => {
      if (prevEl !== stages[currentStage]) {
        prevEl.setAttribute("data-state", "hidden");
      }
    }, 580);

    stepDots.forEach((dot, i) => dot.classList.toggle("active", i === target));
    currentStage = target;
    updateProgressVisuals(target);

    if (target === stages.length - 1) {
      window.setTimeout(() => launchConfetti(), 340);
    }
  }

  // Horizontal touch swipe (ignoring interactive surfaces)
  const stageViewport = document.getElementById("stageViewport");
  let touchStartX = 0;
  let touchStartY = 0;
  let swipeBlocked = false;

  stageViewport.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      swipeBlocked = Boolean(
        e.target.closest(".cake-stage, .booth-machine, .cd-rack, .turntable-card, .bouquet-studio")
      );
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  stageViewport.addEventListener(
    "touchend",
    (e) => {
      if (swipeBlocked || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 62 && Math.abs(dx) > Math.abs(dy) * 1.45) {
        if (dx < 0 && currentStage < stages.length - 1) {
          if (currentStage === 0) unlockSharedAudio();
          goToStage(currentStage + 1);
        } else if (dx > 0 && currentStage > 0) {
          goToStage(currentStage - 1);
        }
      }
    },
    { passive: true }
  );

  // 3. Interactive 5 Wishes Deck (Slide 07)
  const wishesTabsEl = document.getElementById("wishesTabs");
  const wishContentAnim = document.getElementById("wishContentAnim");
  const wishIndexLabel = document.getElementById("wishIndexLabel");
  const wishSeenLabel = document.getElementById("wishSeenLabel");
  const wishCardTitle = document.getElementById("wishCardTitle");
  const wishCardText = document.getElementById("wishCardText");
  const nextWishBtn = document.getElementById("nextWishBtn");

  let activeWishIdx = 0;
  const seenWishes = new Set([0]);
  let wishTabButtons = [];
  let wishSwitchTimer = null;

  function selectWish(idx, silent = false) {
    activeWishIdx = idx;
    seenWishes.add(idx);
    const item = CONFIG.fiveWishes[idx];

    wishTabButtons.forEach((btn, i) => {
      btn.classList.toggle("active", i === idx);
      btn.classList.toggle("seen", seenWishes.has(i));
    });

    const applyText = () => {
      wishIndexLabel.textContent =
        "WISH " + formatTwo(idx + 1) + " / " + formatTwo(CONFIG.fiveWishes.length);
      wishSeenLabel.textContent = seenWishes.size + " OF " + CONFIG.fiveWishes.length + " OPENED";
      wishCardTitle.textContent = item.title;
      wishCardText.textContent = item.text;
      nextWishBtn.innerHTML =
        idx === CONFIG.fiveWishes.length - 1 ? "Back to 01 &larr;" : "Next wish &rarr;";
    };

    if (silent) {
      applyText();
      return;
    }

    playSoftTap(440 + idx * 45);
    wishContentAnim.classList.add("switching");
    if (wishSwitchTimer) clearTimeout(wishSwitchTimer);
    wishSwitchTimer = window.setTimeout(() => {
      applyText();
      wishContentAnim.classList.remove("switching");
    }, 150);
  }

  function renderWishDeck() {
    wishesTabsEl.innerHTML = "";
    wishTabButtons = CONFIG.fiveWishes.map((_, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wish-tab";
      btn.textContent = formatTwo(idx + 1);
      btn.addEventListener("click", () => selectWish(idx));
      wishesTabsEl.appendChild(btn);
      return btn;
    });
    selectWish(0, true);
  }

  nextWishBtn.addEventListener("click", () => {
    selectWish((activeWishIdx + 1) % CONFIG.fiveWishes.length);
  });

  // 4. Global Controls & Boot
  document.getElementById("startBtn").addEventListener("click", () => {
    unlockSharedAudio();
    goToStage(1);
  });

  document.querySelectorAll("[data-nav='next']").forEach((btn) => {
    btn.addEventListener("click", () => goToStage(currentStage + 1));
  });

  document.querySelectorAll("[data-nav='prev']").forEach((btn) => {
    btn.addEventListener("click", () => goToStage(currentStage - 1));
  });

  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", next === "dark" ? "#162848" : "#E8EEF4");
    }
    playSoftTap(560);
  });

  document.getElementById("confettiBtn").addEventListener("click", () => {
    playSuccessChord();
    launchConfetti();
  });

  document.getElementById("replayBtn").addEventListener("click", () => {
    cake.relightAll();
    selectWish(0, true);
    bouquet.reset();
    photobooth.reset();
    goToStage(0);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" && currentStage < stages.length - 1) goToStage(currentStage + 1);
    else if (e.key === "ArrowLeft" && currentStage > 0) goToStage(currentStage - 1);
  });

  // Boot application
  stages.forEach((el, i) => el.setAttribute("data-state", i === 0 ? "active" : "hidden"));
  renderContent();
  renderWishDeck();
  vinyl.init();
  cake.init();
  bouquet.init();
  photobooth.init();
  updateProgressVisuals(0);
  resizeCanvas();
})((window.BdayApp = window.BdayApp || {}));
