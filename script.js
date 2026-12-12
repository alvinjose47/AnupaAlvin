/* ============================================================
   SETTINGS — edit these if anything changes
   ============================================================ */

// Paste your Google Apps Script "Web app URL" here (see SETUP-GUIDE.md, Step 2)
const RSVP_URL = "https://script.google.com/macros/s/AKfycbyE3qhesw5NUFnjEjOUz_tEMOa0oJ9XFxrRXxjFQi64tc256WYhvaFDtb_XbiT1GafbBg/exec";

// Wedding start: 25 Jan 2027, 3:00 PM India time
const WEDDING_DATE = new Date("2027-01-25T15:00:00+05:30");

// Church location (same place for Holy Mass and Reception)
const MAP_LINK = "https://maps.app.goo.gl/5GnF8K7akxqQ3Lb17";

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
    const diff = WEDDING_DATE - new Date();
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

/* ---------- Map, directions & QR code ---------- */
(function venue() {
  document.getElementById("directions").href = MAP_LINK;
  const qr =
    "https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=0&color=9c5864&data=" +
    encodeURIComponent(MAP_LINK);
  document.getElementById("qr").src = qr;
  document.getElementById("qr-download").href = qr + "&format=png";
})();

/* ---------- Add to calendar ---------- */
(function calendar() {
  const title = "Wedding of Alvin & Anupa";
  const details =
    "3:00 PM Holy Mass at St. Joseph's Church, Besleham\n" +
    "6:30 PM Reception at St. Joseph's Church Parish Hall\n\n" +
    "Directions: " + MAP_LINK;
  const location = "St. Joseph's Church, Besleham, Karukutty, Angamaly, Kerala";
  // 3:00 PM – 10:00 PM IST, written in UTC
  const start = "20270125T093000Z";
  const end = "20270125T163000Z";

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
      "PRODID:-//Alvin & Anupa//Wedding//EN",
      "BEGIN:VEVENT",
      "UID:alvin-anupa-wedding-20270125",
      "DTSTAMP:20261212T000000Z",
      "DTSTART:" + start,
      "DTEND:" + end,
      "SUMMARY:" + esc(title),
      "DESCRIPTION:" + esc(details),
      "LOCATION:" + esc(location),
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:Wedding of Alvin & Anupa tomorrow",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "Alvin-Anupa-Wedding.ics";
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

  // Hide "number of guests" if they say No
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
      return show("RSVP is not connected yet. (Add your Google Script URL in js/script.js.)", "err");
    }

    const data = new URLSearchParams({
      name,
      attending,
      guests: attending === "Yes" ? form.guests.value : "0",
    });

    btn.disabled = true;
    btn.textContent = "Sending…";
    try {
      await fetch(RSVP_URL, { method: "POST", mode: "no-cors", body: data });
      form.reset();
      guestsWrap.hidden = false;
      show(
        attending === "Yes"
          ? "Thank you, " + name + "! We can't wait to celebrate with you. 💐"
          : "Thank you, " + name + ". You'll be missed — thank you for your blessings. 🤍",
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

  // Show the button only when music.mp3 exists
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
