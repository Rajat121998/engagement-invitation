"use strict";

// Use relative asset paths so the invitation also works under a GitHub Pages project URL.
const invitationMedia = {
  groomPhoto: "",
  bridePhoto: "",
  venuePhoto: "",
  musicFile: "", // Empty uses the original instrumental; set to "assets/music.mp3" to replace it.
  directionsUrl: "" // Add the confirmed venue's Google Maps link, not just a city pin.
};

(() => {
  const byId = id => document.getElementById(id);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cover = byId("cover");
  const invitation = byId("invitation");
  const openButton = byId("open-invitation");
  const musicButton = byId("music-toggle");
  const musicStatus = byId("music-status");
  let opened = false;
  let musicWanted = false;
  let context;
  let master;
  let scheduler;
  let nextBeat = 0;
  let beat = 0;
  const fileAudio = invitationMedia.musicFile ? new Audio(invitationMedia.musicFile) : null;
  if (fileAudio) { fileAudio.loop = true; fileAudio.volume = .35; fileAudio.preload = "none"; }

  function updateMusicUI(playing) {
    musicButton.setAttribute("aria-pressed", String(playing));
    musicButton.setAttribute("aria-label", playing ? "Pause background music" : "Play background music");
    byId("music-label").textContent = playing ? (fileAudio ? "Music on" : "Original instrumental") : "Music off";
  }

  function showMusicError(message, error) {
    musicWanted = false;
    clearInterval(scheduler);
    scheduler = undefined;
    updateMusicUI(false);
    musicStatus.textContent = message;
    musicStatus.hidden = false;
    console.error(message, error);
  }

  // An original D-major / B-minor / G / A soundscape, not a recording of a commercial song.
  function createInstrument() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Web Audio is not supported by this browser.");
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = .23;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2600;
    const delay = context.createDelay(1);
    delay.delayTime.value = .36;
    const feedback = context.createGain();
    feedback.gain.value = .23;
    const wet = context.createGain();
    wet.gain.value = .17;
    master.connect(filter);
    filter.connect(context.destination);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(context.destination);
    context.onstatechange = () => {
      const playing = musicWanted && context.state === "running";
      updateMusicUI(playing);
      if (playing && !scheduler) {
        nextBeat = context.currentTime + .05;
        scheduleMusic();
        scheduler = setInterval(scheduleMusic, 200);
      } else if (!playing) {
        clearInterval(scheduler);
        scheduler = undefined;
      }
    };
  }

  function note(midi, at, duration, volume, pad = false) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = pad ? "sine" : "triangle";
    oscillator.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + (pad ? .7 : .015));
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(at);
    oscillator.stop(at + duration + .03);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  function scheduleMusic() {
    if (context.state !== "running") return;
    const chords = [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]];
    const pattern = [0, 2, 1, 3, 2, 1, 0, 2];
    while (nextBeat < context.currentTime + .8) {
      const chord = chords[Math.floor(beat / 8) % chords.length];
      const index = beat % 8;
      if (index === 0) chord.slice(0, 3).forEach(midi => note(midi - 12, nextBeat, 4.9, .065, true));
      note(chord[pattern[index]] + 12, nextBeat, 2.1, index % 2 === 0 ? .085 : .055);
      nextBeat += .68;
      beat = (beat + 1) % 32;
    }
  }

  async function startMusic() {
    musicWanted = true;
    musicStatus.hidden = true;
    musicButton.disabled = true;
    try {
      if (fileAudio) {
        await fileAudio.play();
      } else {
        if (!context) createInstrument();
        await context.resume();
        if (context.state !== "running") throw new Error("Audio playback was blocked.");
        nextBeat = context.currentTime + .05;
        clearInterval(scheduler);
        scheduleMusic();
        scheduler = setInterval(scheduleMusic, 200);
      }
      updateMusicUI(true);
    } catch (error) {
      if (fileAudio) fileAudio.pause();
      showMusicError("Music couldn’t start. Tap the music button to retry, or continue without sound.", error);
    } finally {
      musicButton.disabled = false;
    }
  }

  async function stopMusic() {
    musicWanted = false;
    clearInterval(scheduler);
    scheduler = undefined;
    try {
      if (fileAudio) fileAudio.pause();
      else if (context && context.state === "running") await context.suspend();
      updateMusicUI(false);
    } catch (error) {
      showMusicError("Unable to pause the music. Close this page to stop playback.", error);
    }
  }

  musicButton.addEventListener("click", () => {
    const playing = fileAudio ? !fileAudio.paused : context && context.state === "running" && musicWanted;
    if (playing) void stopMusic();
    else void startMusic();
  });
  if (fileAudio) {
    fileAudio.addEventListener("error", () => showMusicError("The music file could not be loaded. Check its path and format.", fileAudio.error));
    fileAudio.addEventListener("pause", () => updateMusicUI(false));
    fileAudio.addEventListener("playing", () => updateMusicUI(true));
  }

  cover.hidden = false;
  document.body.classList.add("cover-active");
  invitation.inert = true;
  openButton.focus({ preventScroll: true });
  function openInvitation() {
    if (opened) return;
    opened = true;
    void startMusic();
    cover.classList.add("dismissed");
    document.body.classList.remove("cover-active");
    invitation.inert = false;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    byId("music-control").hidden = false;
    const heading = byId("couple-names");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    setTimeout(() => { cover.hidden = true; }, reducedMotion ? 0 : 1450);
  }
  openButton.addEventListener("click", openInvitation);
  cover.addEventListener("keydown", event => {
    if (event.key === "Escape") openInvitation();
    if (event.key === "Tab") {
      event.preventDefault();
      openButton.focus();
    }
  });

  for (const [kind, path] of [["groom", invitationMedia.groomPhoto], ["bride", invitationMedia.bridePhoto], ["venue", invitationMedia.venuePhoto]]) {
    if (!path) continue;
    const photo = byId(kind + "-photo");
    photo.loading = "eager";
    photo.addEventListener("load", () => {
      photo.hidden = false;
      byId(kind + "-placeholder").hidden = true;
      byId(kind + "-error").hidden = true;
    });
    photo.addEventListener("error", () => {
      photo.hidden = true;
      byId(kind + "-placeholder").hidden = false;
      const error = byId(kind + "-error");
      error.textContent = "This photo could not be loaded. Please check its file path.";
      error.hidden = false;
      console.error("Invitation photo could not be loaded:", kind, path);
    });
    photo.src = path;
  }
  if (invitationMedia.directionsUrl) {
    try {
      const url = new URL(invitationMedia.directionsUrl, location.href);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Directions must use HTTP or HTTPS.");
      byId("directions-link").href = url.href;
      byId("directions-link").hidden = false;
    } catch (error) {
      byId("venue-error").textContent = "The directions link is invalid. Please provide a complete HTTP or HTTPS address.";
      byId("venue-error").hidden = false;
      console.error("Invalid directions link:", invitationMedia.directionsUrl, error);
    }
  }

  const eventTimestamp = Date.parse("2027-01-25T14:00:00+05:30");
  const units = ["days", "hours", "minutes", "seconds"].map(byId);
  function updateCountdown() {
    const remaining = Math.max(0, Math.floor((eventTimestamp - Date.now()) / 1000));
    const values = [Math.floor(remaining / 86400), Math.floor(remaining % 86400 / 3600), Math.floor(remaining % 3600 / 60), remaining % 60];
    units.forEach((element, index) => { element.textContent = String(values[index]).padStart(2, "0"); });
    if (remaining === 0) {
      byId("countdown").hidden = true;
      byId("countdown-title").textContent = "Our forever has begun";
      byId("countdown-message").lang = "en";
      byId("countdown-message").textContent = "Thank you for your love and blessings as we begin this new chapter.";
    }
    return remaining > 0;
  }
  byId("countdown-section").hidden = false;
  if (updateCountdown()) {
    const interval = setInterval(() => { if (!updateCountdown()) clearInterval(interval); }, 1000);
  }

  byId("calendar-button").hidden = false;
  byId("calendar-button").addEventListener("click", () => {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const calendar = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rajat and Muskan//Engagement//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:rajat-muskan-engagement-20270125@invitation.local", "DTSTAMP:" + stamp, "DTSTART:20270125T083000Z", "SUMMARY:Rajat Gupta & Muskan Porwal - Engagement", "LOCATION:Etawah - exact venue to be announced", "DESCRIPTION:Engagement ceremony at 2 PM IST. Exact venue to be announced.", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
    const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "rajat-muskan-engagement.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const scratchCard = byId("scratch-card");
  const canvas = byId("scratch-canvas");
  const ctx = canvas.getContext("2d");
  let revealed = false;
  let drawing = false;
  let lastPoint;
  let scratchWidth = 0;
  function celebrateDate() {
    if (reducedMotion) return;
    const rect = scratchCard.getBoundingClientRect();
    const burst = document.createElement("div");
    burst.className = "celebration-burst";
    burst.setAttribute("aria-hidden", "true");
    const colors = ["#c49a4d", "#e2bc77", "#d794a2", "#ad5d76", "#f4d7b0", "#fff0cc"];
    for (let i = 0; i < 120; i++) {
      const side = i % 2;
      const direction = side === 0 ? 1 : -1;
      const distance = direction * (55 + Math.random() * 260);
      const spin = direction * (180 + Math.random() * 540);
      const piece = document.createElement("span");
      piece.className = "celebration-piece" + (i % 3 === 0 ? " star" : i % 4 === 0 ? " round" : "");
      piece.style.left = Math.max(12, Math.min(innerWidth - 12, side === 0 ? rect.left + 18 : rect.right - 18)) + "px";
      piece.style.top = Math.max(0, Math.min(innerHeight, rect.bottom - 35)) + "px";
      piece.style.setProperty("--piece-color", colors[i % colors.length]);
      piece.style.setProperty("--mid-x", distance * .6 + "px");
      piece.style.setProperty("--end-x", distance + "px");
      piece.style.setProperty("--rise-y", -(110 + Math.random() * 210) + "px");
      piece.style.setProperty("--fall-y", 180 + Math.random() * 160 + "px");
      piece.style.setProperty("--mid-spin", spin * .35 + "deg");
      piece.style.setProperty("--end-spin", spin + "deg");
      piece.style.setProperty("--flight-duration", 2000 + Math.random() * 700 + "ms");
      piece.style.setProperty("--flight-delay", (i < 80 ? 0 : 260) + Math.random() * 180 + "ms");
      burst.appendChild(piece);
    }
    for (let i = 0; i < 18; i++) {
      const angle = i / 18 * Math.PI * 2;
      const sparkle = document.createElement("span");
      sparkle.className = "celebration-sparkle";
      const x = rect.left + rect.width / 2 + Math.cos(angle) * (rect.width / 2 + 24);
      const y = rect.top + rect.height / 2 + Math.sin(angle) * (rect.height / 2 + 24);
      sparkle.style.left = Math.max(8, Math.min(innerWidth - 26, x)) + "px";
      sparkle.style.top = Math.max(8, Math.min(innerHeight - 26, y)) + "px";
      sparkle.style.setProperty("--piece-color", i % 2 === 0 ? "#d4a34f" : "#edc77b");
      sparkle.style.setProperty("--sparkle-size", 10 + Math.random() * 8 + "px");
      sparkle.style.setProperty("--twinkle-delay", i % 6 * 90 + "ms");
      burst.appendChild(sparkle);
    }
    document.body.appendChild(burst);
    setTimeout(() => { burst.remove(); }, 3500);
  }
  function revealDate(celebrate = true) {
    if (revealed) return;
    revealed = true;
    scratchCard.classList.add("revealed");
    byId("reveal-date").textContent = "25 January 2027 · 2:00 PM IST";
    byId("reveal-date").setAttribute("aria-label", "Date revealed: 25 January 2027 at 2 PM IST");
    if (celebrate) {
      byId("reveal-message").hidden = false;
      celebrateDate();
    }
  }
  function paintScratch() {
    if (revealed || !ctx) return;
    const width = scratchCard.clientWidth;
    if (scratchWidth === width) return;
    scratchWidth = width;
    const height = scratchCard.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.scale(ratio, ratio);
    const gold = ctx.createLinearGradient(0, 0, width, height);
    gold.addColorStop(0, "#dcc495"); gold.addColorStop(.45, "#bb9359"); gold.addColorStop(1, "#e4cda2");
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#fff4dd90";
    ctx.strokeRect(12, 12, width - 24, height - 24);
    ctx.fillStyle = "#624628";
    ctx.textAlign = "center";
    ctx.font = "italic 37px Georgia";
    ctx.fillText("R & M", width / 2, height / 2 - 14);
    ctx.font = "11px Arial";
    ctx.fillText("SCRATCH TO REVEAL OUR SPECIAL DAY", width / 2, height / 2 + 24);
  }
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  canvas.addEventListener("pointerdown", event => {
    if (!ctx || revealed) return;
    drawing = true;
    lastPoint = point(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (!drawing || !ctx) return;
    const current = point(event);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 45;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(lastPoint.x, lastPoint.y); ctx.lineTo(current.x, current.y); ctx.stroke();
    lastPoint = current;
  });
  function finishScratch() {
    if (!drawing || !ctx) return;
    drawing = false;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0;
    let sampled = 0;
    for (let i = 3; i < pixels.length; i += 64) { sampled++; if (pixels[i] < 128) clear++; }
    if (clear / sampled > .4) revealDate();
  }
  canvas.addEventListener("pointerup", finishScratch);
  canvas.addEventListener("pointercancel", finishScratch);
  byId("reveal-date").addEventListener("click", () => revealDate());
  byId("scratch-section").hidden = false;
  if (!ctx) revealDate(false);
  else {
    paintScratch();
    if (window.ResizeObserver) new ResizeObserver(paintScratch).observe(scratchCard);
    else window.addEventListener("resize", paintScratch);
  }

  if (!reducedMotion) {
    for (let i = 0; i < 12; i++) {
      const petal = document.createElement("span");
      petal.className = "petal";
      petal.style.left = (i * 8.3) + "%";
      petal.style.setProperty("--duration", (13 + i % 5 * 2) + "s");
      petal.style.setProperty("--delay", (-i * 2.4) + "s");
      byId("petals").appendChild(petal);
    }
  }
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
      });
    }, { threshold: .1 });
    document.querySelectorAll("[data-reveal]").forEach(element => { element.classList.add("will-reveal"); observer.observe(element); });
  }
})();
