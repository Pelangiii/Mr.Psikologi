(function (App) {
  "use strict";

  const confettiCanvas = document.getElementById("confettiCanvas");
  const confettiCtx = confettiCanvas.getContext("2d");

  // Navy Study palette + celebratory metallic gold and pastels
  const CONFETTI_COLORS = [
    "#E8EEF4",
    "#90A8C0",
    "#3A6090",
    "#FFE082",
    "#FF8FA3",
    "#6EE7B7",
    "#FFFFFF"
  ];

  let particles = [];
  let confettiRaf = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = Math.floor(window.innerWidth * dpr);
    confettiCanvas.height = Math.floor(window.innerHeight * dpr);
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function tickConfetti() {
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx + Math.sin(p.tilt) * 0.4;
      p.y += p.vy;
      p.rot += p.rotSpd;
      p.tilt += p.tiltSpd;

      if (p.life > p.maxLife * 0.65) {
        p.opacity = Math.max(0, 1 - (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35));
      }

      if (p.opacity <= 0.01 || p.y > window.innerHeight + 24) {
        particles.splice(i, 1);
        continue;
      }

      confettiCtx.save();
      confettiCtx.globalAlpha = p.opacity;
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.fillStyle = p.color;

      if (p.round) {
        confettiCtx.beginPath();
        confettiCtx.arc(0, 0, p.h * 0.65, 0, Math.PI * 2);
        confettiCtx.fill();
      } else {
        const fl = Math.cos(p.tilt);
        confettiCtx.fillRect(-p.w * 0.5, -p.h * 0.5 * fl, p.w, Math.max(1.5, p.h * Math.abs(fl)));
      }
      confettiCtx.restore();
    }

    if (particles.length > 0) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    } else {
      confettiRaf = null;
      confettiCanvas.style.display = "none";
    }
  }

  function emitParticles(
    x,
    y,
    count,
    spread = Math.PI * 2,
    baseAngle = -Math.PI / 2,
    minSpd = 4,
    maxSpd = 11
  ) {
    confettiCanvas.style.display = "block";
    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      const speed = minSpd + Math.random() * (maxSpd - minSpd);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        gravity: 0.16 + Math.random() * 0.07,
        drag: 0.985,
        w: 5 + Math.random() * 5.5,
        h: 3 + Math.random() * 4,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        round: Math.random() < 0.25,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 0.2,
        tilt: Math.random() * Math.PI * 2,
        tiltSpd: 0.08 + Math.random() * 0.1,
        life: 0,
        maxLife: 120 + Math.random() * 65,
        opacity: 1
      });
    }
    if (!confettiRaf) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    }
  }

  function launchConfetti() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    emitParticles(w * 0.16, h * 0.72, 50, 0.95, -Math.PI * 0.34, 8, 14.5);
    emitParticles(w * 0.84, h * 0.72, 50, 0.95, -Math.PI * 0.66, 8, 14.5);
    window.setTimeout(() => {
      emitParticles(w * 0.5, h * 0.42, 55, Math.PI * 2, -Math.PI / 2, 4.5, 11);
    }, 180);
  }

  window.addEventListener("resize", resizeCanvas);

  App.confetti = {
    resizeCanvas,
    emitParticles,
    launchConfetti
  };
})((window.BdayApp = window.BdayApp || {}));
