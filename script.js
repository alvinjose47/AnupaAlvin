/* ============================================================
   SETTINGS — edit these if anything changes
   ============================================================ */

// Paste your NEW Google Apps Script "Web app URL" for the betrothal here
const RSVP_URL = "https://script.google.com/macros/s/AKfycbyE3qhesw5NUFnjEjOUz_tEMOa0oJ9XFxrRXxjFQi64tc256WYhvaFDtb_XbiT1GafbBg/exec";

// Betrothal: 9 Jan 2027, 12:00 PM India time
const EVENT_DATE = new Date("2027-01-09T12:00:00+05:30");

// Google Maps links
const MAPS = {
  church: "https://maps.app.goo.gl/1y26zpuGNS3nuqux5", // St. Joseph's Church, Alanallur
  hall: "https://maps.app.goo.gl/TyEhA7SkssLuiUXJ7",   // Crown Auditorium, Alanallur
};

/* ============================================================ */

/* ---------- Countdown ---------- */
(function countdown() {
  const el = {
    d: document.getElementById("cd-days"),
    h: document.getElementById("cd-hours"),
    m: document.getElementById("cd-mins"),
    s: document.getElementById("cd-secs"),
  };
  const box = document.getElementById("countdown");
  const done = document.getElementById("countdown-done");

  function tick() {
    const diff = EVENT_DATE - new Date();
    if (diff <= 0) {
      box.hidden = true;
      done.hidden = false;
      return;
    }
    el.d.textContent = Math.floor(diff / 86400000);
    el.h.textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, "0");
    el.m.textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, "0");
    el.s.textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");
    setTimeout(tick, 1000);
  }
  tick();
})();

/* ---------- Nav background on scroll ---------- */
(function nav() {
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 60);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

/* ---------- Fade-in on scroll ---------- */
(function reveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((i) => i.classList.add("visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  items.forEach((i) => io.observe(i));
})();

/* ---------- Directions & QR codes (one per venue) ---------- */
(function venues() {
  const qrUrl = (link) =>
    "https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=0&color=2f3e5c&data=" +
    encodeURIComponent(link);

  Object.entries(MAPS).forEach(([key, link]) => {
    document.querySelectorAll(`[data-dir="${key}"]`).forEach((a) => (a.href = link));
    document.querySelectorAll(`[data-map="${key}"]`).forEach((img) => (img.src = qrUrl(link)));
    document.querySelectorAll(`[data-save="${key}"]`).forEach((a) => (a.href = qrUrl(link) + "&format=png"));
  });
})();

/* ---------- Add to calendar ---------- */
(function calendar() {
  const title = "Betrothal of Anupa & Alvin";
  const details =
    "12:00 PM Betrothal Ceremony at St. Joseph's Syro-Malabar Church, Alanallur\n" +
    "12:30 PM Lunch at Crown Auditorium, Alanallur\n\n" +
    "Church: " + MAPS.church + "\nAuditorium: " + MAPS.hall;
  const location = "St. Joseph's Syro-Malabar Church, Alanallur, Kerala";
  // 12:00 PM – 3:00 PM IST, written in UTC
  const start = "20270109T063000Z";
  const end = "20270109T093000Z";

  document.getElementById("gcal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(title) +
    "&dates=" + start + "/" + end +
    "&details=" + encodeURIComponent(details) +
    "&location=" + encodeURIComponent(location);

  document.getElementById("ics").addEventListener("click", () => {
    const esc = (s) => s.replace(/[,;\\]/g, "\\$&").replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Anupa & Alvin//Betrothal//EN",
      "BEGIN:VEVENT",
      "UID:anupa-alvin-betrothal-20270109",
      "DTSTAMP:20261212T000000Z",
      "DTSTART:" + start,
      "DTEND:" + end,
      "SUMMARY:" + esc(title),
      "DESCRIPTION:" + esc(details),
      "LOCATION:" + esc(location),
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:Betrothal of Anupa & Alvin tomorrow",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "Anupa-Alvin-Betrothal.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
})();

/* ---------- RSVP form ---------- */
(function rsvp() {
  const form = document.getElementById("rsvp-form");
  const msg = document.getElementById("form-msg");
  const btn = document.getElementById("rsvp-btn");
  const guestsWrap = document.getElementById("guests-wrap");

  form.querySelectorAll('input[name="attending"]').forEach((r) =>
    r.addEventListener("change", () => {
      guestsWrap.hidden = form.attending.value === "No";
    })
  );

  function show(text, type) {
    msg.textContent = text;
    msg.className = "form-msg " + type;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = form.elements.namedItem("name").value.trim();
    const attending = form.attending.value;

    if (!name) return show("Please enter your name.", "err");
    if (!attending) return show("Please let us know if you can attend.", "err");
    if (form.website.value) return; // spam bot

    if (!RSVP_URL.startsWith("https://script.google.com/")) {
      return show("RSVP is not connected yet. (Add your Google Script URL in script.js.)", "err");
    }

    const data = new URLSearchParams({
      name,
      attending,
      guests: attending === "Yes" ? form.guests.value : "0",
      message: form.message.value.trim(),
    });

    btn.disabled = true;
    btn.textContent = "Sending…";
    try {
      await fetch(RSVP_URL, { method: "POST", mode: "no-cors", body: data });
      form.reset();
      guestsWrap.hidden = false;
      show(
        attending === "Yes"
          ? "Thank you, " + name + "! We look forward to seeing you. 💍"
          : "Thank you, " + name + ". You'll be missed — thank you for your prayers. 🤍",
        "ok"
      );
    } catch (err) {
      show("Sorry, something went wrong. Please check your internet and try again.", "err");
    } finally {
      btn.disabled = false;
      btn.textContent = "Send RSVP";
    }
  });
})();

/* ---------- Background music ---------- */
(function music() {
  const audio = document.getElementById("music");
  const btn = document.getElementById("music-btn");

  audio.addEventListener("loadedmetadata", () => (btn.hidden = false));
  audio.volume = 0.5;

  btn.addEventListener("click", () => {
    if (audio.paused) {
      audio.play().then(() => {
        btn.classList.add("playing");
        btn.setAttribute("aria-label", "Pause music");
      }).catch(() => {});
    } else {
      audio.pause();
      btn.classList.remove("playing");
      btn.setAttribute("aria-label", "Play music");
    }
  });
})();
