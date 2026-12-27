(function (App) {
  "use strict";

  const { CONFIG, formatTwo, audio } = App;
  const { sharedTrackAudio, unlockSharedAudio, playSoftTap, playVinylDropSfx } = audio;

  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const soundLabel = document.getElementById("soundLabel");
  const cdDeckDropzone = document.getElementById("cdDeckDropzone");
  const turntableChassis = document.getElementById("turntableChassis");
  const cdPlatter = document.getElementById("cdPlatter");
  const platterEmptyLabel = document.getElementById("platterEmptyLabel");
  const platterDiscWrap = document.getElementById("platterDiscWrap");
  const platterDiscImg = document.getElementById("platterDiscImg");
  const deckLed = document.getElementById("deckLed");
  const deckStatusText = document.getElementById("deckStatusText");
  const deckTrackTitle = document.getElementById("deckTrackTitle");
  const deckTrackArtist = document.getElementById("deckTrackArtist");
  const deckWave = document.getElementById("deckWave");
  const deckPlayPauseBtn = document.getElementById("deckPlayPauseBtn");
  const deckEjectBtn = document.getElementById("deckEjectBtn");
  const ttStartBtn = document.getElementById("ttStartBtn");
  const cdRackEl = document.getElementById("cdRack");
  const cdDragGhost = document.getElementById("cdDragGhost");
  const cdDragGhostImg = document.getElementById("cdDragGhostImg");

  const trackMeta = CONFIG.playlist.map(() => ({ artwork: "", previewUrl: "" }));
  let selectedTrackIdx = null;
  let cdTileEls = [];
  let soundOn = false;
  let ytPlayer = null;
  let ytReady = false;
  let ytBlockedGlobal = window.location.protocol === "file:";
  let cdWatchdogTimer = null;

  sharedTrackAudio.addEventListener("timeupdate", () => {
    if (!sharedTrackAudio.duration || !soundOn || selectedTrackIdx === null) return;
    const rem = sharedTrackAudio.duration - sharedTrackAudio.currentTime;
    if (rem < 1.1) {
      sharedTrackAudio.volume = Math.max(0.06, (rem / 1.1) * 0.78);
    } else if (sharedTrackAudio.currentTime < 0.7) {
      sharedTrackAudio.volume = Math.min(0.78, (sharedTrackAudio.currentTime / 0.7) * 0.78);
    } else {
      sharedTrackAudio.volume = 0.78;
    }
  });

  function pauseAllTrackAudio() {
    if (cdWatchdogTimer) {
      clearTimeout(cdWatchdogTimer);
      cdWatchdogTimer = null;
    }
    sharedTrackAudio.pause();
    if (ytReady && ytPlayer && ytPlayer.pauseVideo) {
      try {
        ytPlayer.pauseVideo();
      } catch (_) {
        // Ignore YouTube state errors
      }
    }
  }

  function playSelectedPreview(idx) {
    const meta = trackMeta[idx];
    if (!meta || !meta.previewUrl) return;
    if (ytReady && ytPlayer && ytPlayer.pauseVideo) {
      try {
        ytPlayer.pauseVideo();
      } catch (_) {
        // Ignore YouTube state errors
      }
    }
    if (sharedTrackAudio.src !== meta.previewUrl) {
      sharedTrackAudio.src = meta.previewUrl;
    }
    sharedTrackAudio.volume = 0.78;
    sharedTrackAudio.play().catch(() => {});
  }

  function createYouTubePlayer() {
    try {
      ytPlayer = new window.YT.Player("ytPlayer", {
        height: "200",
        width: "240",
        videoId: CONFIG.playlist[0].ytId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          playsinline: 1,
          modestbranding: 1,
          origin: window.location.origin
        },
        events: {
          onReady: () => {
            ytReady = true;
            ytPlayer.setVolume(75);
          },
          onStateChange: (ev) => {
            if (ev.data === 1 && cdWatchdogTimer) {
              clearTimeout(cdWatchdogTimer);
              cdWatchdogTimer = null;
            } else if (ev.data === 0 && soundOn && ytPlayer && ytPlayer.playVideo) {
              ytPlayer.seekTo(0);
              ytPlayer.playVideo();
            }
          },
          onError: () => {
            if (cdWatchdogTimer) {
              clearTimeout(cdWatchdogTimer);
              cdWatchdogTimer = null;
            }
            if (selectedTrackIdx !== null && soundOn) {
              playSelectedPreview(selectedTrackIdx);
            }
          }
        }
      });
    } catch (_) {
      ytBlockedGlobal = true;
    }
  }

  function loadYouTubeApi() {
    if (ytBlockedGlobal) return;
    if (window.YT && window.YT.Player) {
      createYouTubePlayer();
      return;
    }
    window.onYouTubeIframeAPIReady = () => createYouTubePlayer();
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onerror = () => {
      ytBlockedGlobal = true;
    };
    document.head.appendChild(tag);
  }

  function playSelectedTrackAudio(track) {
    const idx = CONFIG.playlist.indexOf(track);
    pauseAllTrackAudio();

    if (track.ytId && !ytBlockedGlobal && ytReady && ytPlayer && ytPlayer.loadVideoById) {
      try {
        ytPlayer.unMute();
        ytPlayer.setVolume(75);
        ytPlayer.loadVideoById({ videoId: track.ytId });
        ytPlayer.playVideo();

        cdWatchdogTimer = window.setTimeout(() => {
          if (!soundOn || selectedTrackIdx !== idx) return;
          const st = ytPlayer && ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1;
          if (st !== 1) playSelectedPreview(idx);
        }, 2100);
        return;
      } catch (_) {
        // Fallback to iTunes preview below
      }
    }

    playSelectedPreview(idx);
  }

  function syncDeckUI() {
    cdTileEls.forEach((el, i) => el.classList.toggle("active-track", i === selectedTrackIdx));
    soundToggleBtn.classList.toggle("visible", selectedTrackIdx !== null);

    if (selectedTrackIdx === null) {
      turntableChassis.classList.remove("spinning");
      cdPlatter.classList.remove("loaded", "playing");
      platterDiscWrap.classList.remove("show", "spinning");
      platterEmptyLabel.style.display = "block";
      deckLed.classList.remove("on");
      deckWave.classList.remove("active");
      deckStatusText.textContent = "READY FOR VINYL";
      deckTrackTitle.textContent = "No record loaded";
      deckTrackArtist.textContent = "Drag a vinyl sleeve below";
      deckPlayPauseBtn.style.display = "none";
      deckEjectBtn.style.display = "none";
      return;
    }

    const track = CONFIG.playlist[selectedTrackIdx];
    const meta = trackMeta[selectedTrackIdx];

    turntableChassis.classList.toggle("spinning", soundOn);
    cdPlatter.classList.add("loaded");
    cdPlatter.classList.toggle("playing", soundOn);
    platterEmptyLabel.style.display = "none";
    platterDiscWrap.classList.add("show");
    platterDiscWrap.classList.toggle("spinning", soundOn);
    deckWave.classList.toggle("active", soundOn);

    if (meta && meta.artwork) {
      platterDiscImg.src = meta.artwork;
      platterDiscImg.classList.add("art-ready");
    } else {
      platterDiscImg.classList.remove("art-ready");
    }

    deckLed.classList.toggle("on", soundOn);
    deckStatusText.textContent = soundOn ? "NOW SPINNING" : "PAUSED";
    deckTrackTitle.textContent = track.title;
    deckTrackArtist.textContent = track.artist;
    deckPlayPauseBtn.style.display = "inline-flex";
    deckPlayPauseBtn.textContent = soundOn ? "Pause" : "Play";
    deckEjectBtn.style.display = "inline-flex";
  }

  function setSound(enabled) {
    if (selectedTrackIdx === null) return;
    soundOn = enabled;
    soundToggleBtn.classList.toggle("active", soundOn);
    soundToggleBtn.setAttribute("aria-pressed", String(soundOn));
    soundLabel.textContent = soundOn ? "Sound On" : "Sound Off";

    if (soundOn) {
      playSelectedTrackAudio(CONFIG.playlist[selectedTrackIdx]);
    } else {
      pauseAllTrackAudio();
    }
    syncDeckUI();
  }

  function loadTrackOnDeck(idx) {
    unlockSharedAudio();
    playVinylDropSfx();
    selectedTrackIdx = idx;
    soundOn = true;
    soundToggleBtn.classList.add("active");
    soundToggleBtn.setAttribute("aria-pressed", "true");
    soundLabel.textContent = "Sound On";
    playSelectedTrackAudio(CONFIG.playlist[idx]);
    syncDeckUI();
  }

  function ejectTrackFromDeck() {
    playSoftTap(350);
    pauseAllTrackAudio();
    selectedTrackIdx = null;
    soundOn = false;
    soundToggleBtn.classList.remove("active");
    soundToggleBtn.setAttribute("aria-pressed", "false");
    soundLabel.textContent = "Sound Off";
    syncDeckUI();
  }

  function prefetchPlaylistMetadata() {
    CONFIG.playlist.forEach((track, idx) => {
      const cbName = "__itTrackCb_" + idx;
      window[cbName] = (data) => {
        try {
          const results = (data && data.results) || [];
          const match =
            results.find((r) => {
              const a = (r.artistName || "").toLowerCase();
              const t = (r.trackName || "").toLowerCase();
              return a.includes(track.matchArtist) && t === track.matchTitle && r.artworkUrl100;
            }) ||
            results.find((r) => {
              const a = (r.artistName || "").toLowerCase();
              const t = (r.trackName || "").toLowerCase();
              return (
                a.includes(track.matchArtist) &&
                t.includes(track.matchTitle) &&
                !t.includes("karaoke") &&
                r.artworkUrl100
              );
            }) ||
            results.find((r) => r.artworkUrl100);

          if (match) {
            const artUrl = (match.artworkUrl100 || "").replace("100x100bb", "600x600bb");
            trackMeta[idx].artwork = artUrl;
            trackMeta[idx].previewUrl = match.previewUrl || "";

            const tile = cdTileEls[idx];
            if (tile && artUrl) {
              const img = tile.querySelector("img");
              if (img) {
                img.onload = () => img.classList.add("art-ready");
                img.src = artUrl;
              }
            }
            if (selectedTrackIdx === idx) {
              syncDeckUI();
              if (soundOn && ytBlockedGlobal) playSelectedPreview(idx);
            }
          }
        } catch (_) {
          // Ignore malformed JSONP responses
        }
      };

      const s = document.createElement("script");
      s.src =
        "https://itunes.apple.com/search?term=" +
        encodeURIComponent(track.query) +
        "&media=music&entity=song&limit=6&callback=" +
        cbName;
      s.async = true;
      document.head.appendChild(s);
    });
  }

  function buildCdRack() {
    cdRackEl.innerHTML = "";
    cdTileEls = CONFIG.playlist.map((track, idx) => {
      const tile = document.createElement("div");
      tile.className = "cd-tile";
      tile.setAttribute("role", "button");
      tile.setAttribute("tabindex", "0");
      tile.setAttribute("aria-label", "Drag or tap " + track.title + " by " + track.artist);
      tile.innerHTML =
        '<div class="sleeve-wrap">' +
        '  <div class="sleeve-peek-vinyl" aria-hidden="true"></div>' +
        '  <div class="sleeve-cover">' +
        '    <span class="cd-tile-fallback">' + formatTwo(idx + 1) + "</span>" +
        '    <img alt="' + track.title + ' album cover" />' +
        "  </div>" +
        "</div>" +
        '<div class="cd-tile-meta">' +
        '  <span class="cd-tile-name">' + track.title + "</span>" +
        '  <span class="cd-tile-artist">' + track.artist + "</span>" +
        "</div>";

      tile.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          loadTrackOnDeck(idx);
        }
      });

      tile.addEventListener("pointerdown", (e) => {
        if (e.button && e.button !== 0) return;
        e.preventDefault();
        unlockSharedAudio();

        const startX = e.clientX;
        const startY = e.clientY;
        let dragged = false;
        const art = trackMeta[idx].artwork;

        const isOverDeck = (cx, cy) => {
          const r = cdDeckDropzone.getBoundingClientRect();
          const pad = 20;
          return cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad;
        };

        const onMove = (mv) => {
          const dist = Math.hypot(mv.clientX - startX, mv.clientY - startY);
          if (!dragged && dist > 7) {
            dragged = true;
            tile.classList.add("dragging-src");
            if (art) {
              cdDragGhostImg.src = art;
              cdDragGhostImg.classList.add("art-ready");
            } else {
              cdDragGhostImg.classList.remove("art-ready");
            }
            cdDragGhost.classList.add("show");
          }
          if (dragged) {
            cdDragGhost.style.transform =
              "translate3d(" + (mv.clientX - 46) + "px, " + (mv.clientY - 46) + "px, 0) scale(1.08)";
            const over = isOverDeck(mv.clientX, mv.clientY);
            cdDeckDropzone.setAttribute("data-hover", String(over));
            if (selectedTrackIdx === null) {
              platterEmptyLabel.innerHTML = over ? "RELEASE<br />TO SPIN" : "DROP VINYL<br />HERE";
            }
          }
        };

        const cleanup = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          tile.classList.remove("dragging-src");
          cdDragGhost.classList.remove("show");
          cdDeckDropzone.setAttribute("data-hover", "false");
          if (selectedTrackIdx === null) platterEmptyLabel.innerHTML = "DROP VINYL<br />HERE";
        };

        const onUp = (up) => {
          const droppedOnDeck = isOverDeck(up.clientX, up.clientY);
          cleanup();
          if (!dragged || droppedOnDeck) loadTrackOnDeck(idx);
        };

        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      });

      cdRackEl.appendChild(tile);
      return tile;
    });
  }

  function initVinylPlayer() {
    soundToggleBtn.addEventListener("click", () => setSound(!soundOn));
    deckPlayPauseBtn.addEventListener("click", () => setSound(!soundOn));
    ttStartBtn.addEventListener("click", () => {
      if (selectedTrackIdx !== null) setSound(!soundOn);
      else loadTrackOnDeck(0);
    });
    deckEjectBtn.addEventListener("click", ejectTrackFromDeck);

    buildCdRack();
    syncDeckUI();
    loadYouTubeApi();
    prefetchPlaylistMetadata();
  }

  App.vinyl = {
    init: initVinylPlayer,
    loadTrackOnDeck,
    ejectTrackFromDeck,
    setSound,
    pauseAllTrackAudio
  };
})((window.BdayApp = window.BdayApp || {}));
