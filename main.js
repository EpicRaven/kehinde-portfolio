/* ==========================================================================
   Kehinde Ogunrotimi — AI Platform Engineer
   Portfolio interactions: vanilla JS, no dependencies, no build step.
   Works over http:// (fetch data/content.json) and file:// (inline fallback).
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------------------------------------------------------------
     0. Helpers & capability flags
     --------------------------------------------------------------------- */
  var doc = document;
  var root = doc.documentElement;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var hoverQuery = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : { matches: true };
  var reduced = function () { return !!motionQuery.matches; };
  var canHover = function () { return !!hoverQuery.matches; };

  var supportsIO = typeof IntersectionObserver === "function";

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function icon(id, cls) {
    return '<svg class="icon' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#i-' + esc(id) + '"></use></svg>';
  }

  function safeUrl(url) {
    var u = String(url || "").trim();
    if (/^(https?:|mailto:|tel:|#|\.?\/|assets\/)/i.test(u)) return u;
    return "#";
  }

  /* ---------------------------------------------------------------------
     1. Inline fallback content (used when data/content.json can't be read,
        e.g. when opened directly via file:// in a locked-down browser)
     --------------------------------------------------------------------- */
  var FALLBACK = {
    hero: {
      headline: "I build ML systems and the platforms that run them."
    }
  };

  /* ---------------------------------------------------------------------
     2. Header: scroll state, mobile nav, active section
     --------------------------------------------------------------------- */
  function initHeader() {
    var header = $(".site-header");
    var toggle = $("#nav-toggle");
    var nav = $("#primary-nav");
    if (!header) return;

    function closeNav() {
      if (!nav || !toggle) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    }

    function openNav() {
      if (!nav || !toggle) return;
      nav.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
    }

    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        if (nav.classList.contains("is-open")) closeNav();
        else openNav();
      });

      nav.addEventListener("click", function (event) {
        if (event.target.closest("a")) closeNav();
      });

      doc.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeNav();
      });

      doc.addEventListener("click", function (event) {
        if (!nav.classList.contains("is-open")) return;
        if (nav.contains(event.target) || toggle.contains(event.target)) return;
        closeNav();
      });

      window.addEventListener("resize", function () {
        if (window.innerWidth > 880) closeNav();
      });
    }

    // Header elevation on scroll + back-to-top button
    var toTop = $("#to-top");
    var ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var y = window.pageYOffset || root.scrollTop || 0;
        header.classList.toggle("is-scrolled", y > 12);
        if (toTop) toTop.classList.toggle("is-visible", y > 520);
        ticking = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (toTop) {
      toTop.addEventListener("click", function () {
        scrollToTarget(0);
      });
    }
  }

  /* ---------------------------------------------------------------------
     3. Scroll progress bar
     --------------------------------------------------------------------- */
  function initScrollProgress() {
    var bar = $("#scroll-progress");
    if (!bar) return;
    var ticking = false;

    function update() {
      var y = window.pageYOffset || root.scrollTop || 0;
      var max = Math.max(1, (doc.documentElement.scrollHeight || doc.body.scrollHeight) - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, y / max));
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      ticking = false;
    }

    function request() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
  }

  /* ---------------------------------------------------------------------
     4. Smooth anchor scrolling (respects reduced motion + header offset)
     --------------------------------------------------------------------- */
  function scrollToTarget(target) {
    var top = 0;
    if (typeof target === "number") {
      top = target;
    } else if (target) {
      var header = $(".site-header");
      var offset = (header ? header.getBoundingClientRect().height : 0) + 16;
      top = target.getBoundingClientRect().top + (window.pageYOffset || root.scrollTop) - offset;
    }
    top = Math.max(0, Math.round(top));
    if (reduced()) {
      window.scrollTo(0, top);
    } else {
      window.scrollTo({ top: top, behavior: "smooth" });
    }
  }

  function initAnchors() {
    doc.addEventListener("click", function (event) {
      var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      var target = doc.getElementById(hash.slice(1));
      if (!target) return;

      event.preventDefault();
      scrollToTarget(target);

      // Move keyboard focus to the destination without a second jump.
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      try {
        target.focus({ preventScroll: true });
      } catch (err) {
        target.focus();
      }

      if (window.history && window.history.pushState) {
        window.history.pushState(null, "", hash);
      }
    });
  }

  /* ---------------------------------------------------------------------
     5. Active nav link as sections scroll past
     --------------------------------------------------------------------- */
  function initActiveNav() {
    var links = $$(".nav__link");
    if (!links.length || !supportsIO) return;

    var map = {};
    var sections = [];
    links.forEach(function (link) {
      var id = (link.getAttribute("href") || "").replace("#", "");
      var section = id ? doc.getElementById(id) : null;
      if (!section) return;
      map[id] = link;
      sections.push(section);
    });
    if (!sections.length) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (link) { link.classList.remove("is-active"); });
          var active = map[entry.target.id];
          if (active) active.classList.add("is-active");
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ---------------------------------------------------------------------
     6. Reveal on scroll with stagger
     --------------------------------------------------------------------- */
  var revealObserver = null;

  function setupReveal() {
    var items = $$(".reveal");

    // Stagger siblings inside the same grid/list so cards cascade in.
    items.forEach(function (item) {
      var parent = item.parentElement;
      if (!parent) return;
      var siblings = $$(".reveal", parent);
      var index = siblings.indexOf(item);
      if (index > 0) {
        var delay = Math.min(index, 6) * 70;
        item.style.setProperty("--reveal-delay", delay + "ms");
      }
    });

    if (reduced() || !supportsIO) {
      items.forEach(function (item) { item.classList.add("is-visible"); });
      return;
    }

    if (revealObserver) revealObserver.disconnect();

    revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    items.forEach(function (item) {
      if (item.classList.contains("is-visible")) return;
      revealObserver.observe(item);
    });
  }

  /* ---------------------------------------------------------------------
     7. Count-up stats
     --------------------------------------------------------------------- */
  function animateCount(el) {
    if (el.dataset.counted === "1") return;
    el.dataset.counted = "1";

    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) return;

    if (reduced()) {
      el.textContent = String(target) + suffix;
      return;
    }

    var duration = 1400;
    var start = null;

    function step(timestamp) {
      if (start === null) start = timestamp;
      var progress = Math.min(1, (timestamp - start) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = Math.round(target * eased);
      el.textContent = String(value) + suffix;
      if (progress < 1) window.requestAnimationFrame(step);
      else el.textContent = String(target) + suffix;
    }

    window.requestAnimationFrame(step);
  }

  function initCounters() {
    var counters = $$(".count");
    if (!counters.length) return;

    if (reduced() || !supportsIO) {
      counters.forEach(animateCount);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );

    counters.forEach(function (counter) { observer.observe(counter); });
  }

  /* ---------------------------------------------------------------------
     8. Magnetic hover (primary CTA only)
     --------------------------------------------------------------------- */
  function initMagnetic() {
    var items = $$(".magnetic");
    if (!items.length || !canHover() || reduced()) return;

    items.forEach(function (item) {
      var frame = null;

      item.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch") return;
        var rect = item.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        var dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

        if (frame) window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(function () {
          item.style.setProperty("--magnet-x", (dx * 6).toFixed(1) + "px");
          item.style.setProperty("--magnet-y", (dy * 5).toFixed(1) + "px");
        });
      });

      item.addEventListener("pointerleave", function () {
        if (frame) window.cancelAnimationFrame(frame);
        item.style.setProperty("--magnet-x", "0px");
        item.style.setProperty("--magnet-y", "0px");
      });
    });
  }

  /* ---------------------------------------------------------------------
     8b. Portrait 3D hover — pointer-tracked lean, spring back on leave
     ---------------------------------------------------------------------
     CSS alone already gives the portrait a hover lift. This only ADDS the
     pointer-tracked lean, and only on devices that really hover with a fine
     pointer. Touch devices and reduced-motion users never reach the handler,
     so no sticky tilt state can survive a tap.
     The pointer is tracked on the flat .portrait__tilt hit area, never on the
     rotating frame, so the frame's edges can't slip out from under the cursor.
     Nothing here is focusable or focus-dependent: keyboard users are untouched.
     --------------------------------------------------------------------- */
  function initPortraitTilt() {
    var wraps = $$(".portrait__tilt");
    if (!wraps.length) return;

    // Gate on the REAL pointer type per event rather than on a media query:
    // some desktop browsers misreport (hover: none) and would silently lose
    // the effect. Touch pointers are ignored outright, so a tap can never
    // leave a sticky tilt behind. Reduced motion always wins.
    var active = function (event) {
      return !reduced() && !!event && event.pointerType !== "touch";
    };

    function flatten(frame) {
      frame.classList.remove("is-tilting");
      frame.style.removeProperty("--tilt-rx");
      frame.style.removeProperty("--tilt-ry");
      frame.style.removeProperty("--tilt-gx");
      frame.style.removeProperty("--tilt-gy");
    }

    wraps.forEach(function (wrap) {
      var frame = $(".portrait__frame", wrap);
      if (!frame) return;

      var frameId = null;
      var maxX = 4.5;
      var maxY = 5.5;

      function readLimits() {
        var cs = window.getComputedStyle(frame);
        var x = parseFloat(cs.getPropertyValue("--tilt-max-x"));
        var y = parseFloat(cs.getPropertyValue("--tilt-max-y"));
        if (isFinite(x) && x > 0) maxX = x;
        if (isFinite(y) && y > 0) maxY = y;
      }

      function onMove(event) {
        if (!active(event)) { flatten(frame); return; }
        var rect = wrap.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        px = Math.min(1, Math.max(0, px));
        py = Math.min(1, Math.max(0, py));

        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = window.requestAnimationFrame(function () {
          frame.classList.add("is-tilting");
          // rotateY follows the pointer's X, rotateX follows its Y (inverted)
          frame.style.setProperty("--tilt-ry", ((px - 0.5) * 2 * maxY).toFixed(2) + "deg");
          frame.style.setProperty("--tilt-rx", ((0.5 - py) * 2 * maxX).toFixed(2) + "deg");
          frame.style.setProperty("--tilt-gx", (px * 100).toFixed(1) + "%");
          frame.style.setProperty("--tilt-gy", (py * 100).toFixed(1) + "%");
        });
      }

      function onLeave() {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = null;
        // Removing the class swaps back to the longer spring-back transition.
        flatten(frame);
      }

      wrap.addEventListener("pointerenter", readLimits);
      wrap.addEventListener("pointermove", onMove);
      wrap.addEventListener("pointerleave", onLeave);
      // Never leave a tilt stuck on if the pointer is cancelled or the tab blurs.
      wrap.addEventListener("pointercancel", onLeave);
      window.addEventListener("blur", onLeave);

      if (motionQuery && motionQuery.addEventListener) {
        motionQuery.addEventListener("change", function () {
          if (reduced()) onLeave();
        });
      }
    });
  }

  /* ---------------------------------------------------------------------
     9. Graceful fallback for external images (icons, GitHub cards)
     --------------------------------------------------------------------- */
  function initImageFallbacks() {
    doc.addEventListener(
      "error",
      function (event) {
        var img = event.target;
        if (!img || img.tagName !== "IMG") return;
        if (img.dataset.fallbackApplied === "1") return;
        img.dataset.fallbackApplied = "1";

        // Icon rows: swap in the readable tool list.
        var media = img.closest ? img.closest(".icon-row__media") : null;
        if (media) {
          media.classList.add("is-failed");
          var rowFallback = media.getAttribute("data-fallback");
          if (rowFallback && !media.querySelector(".icon-row__fallback")) {
            var p = doc.createElement("p");
            p.className = "icon-row__fallback";
            p.textContent = rowFallback;
            media.appendChild(p);
          }
          return;
        }

        // GitHub stat cards: keep the caption and replace the image with a note.
        var figure = img.closest ? img.closest(".stat-card") : null;
        if (figure) {
          figure.classList.add("is-failed");
          var caption = figure.querySelector("figcaption");
          var note = figure.getAttribute("data-fallback") || (caption && caption.getAttribute("data-fallback"));
          if (caption && note) caption.textContent = note;
          return;
        }

        // Generic: hide the broken image rather than showing a broken icon.
        img.style.display = "none";
      },
      true
    );
  }

  /* ---------------------------------------------------------------------
     10. Contact form (progressive enhancement over /api/contact)
     --------------------------------------------------------------------- */
  function initContactForm(strings) {
    var form = $("#contact-form");
    if (!form) return;

    var status = $("#form-status", form);
    var submit = $("#contact-submit", form);
    var submitLabel = submit ? submit.querySelector("span") : null;
    var copy = strings || {};
    var DEFAULT_SUCCESS = "Thanks — your message is in my inbox. I'll get back to you soon.";
    var DEFAULT_OFFLINE = "Thanks - I can't reach the inbox right now, so please email me directly at epicraventavern@gmail.com and I'll reply just as fast.";
    var DEFAULT_ERROR = "Something went wrong sending that. Please email me directly at epicraventavern@gmail.com.";

    function setStatus(message, kind) {
      if (!status) return;
      status.textContent = message;
      status.classList.remove("is-success", "is-error");
      if (kind) status.classList.add(kind);
    }

    function setFieldError(field, message) {
      var input = form.elements[field];
      var errorEl = form.querySelector('[data-error-for="' + field + '"]');
      if (!input || !errorEl) return;
      var wrap = input.closest(".field");
      if (message) {
        errorEl.textContent = message;
        errorEl.hidden = false;
        if (wrap) wrap.classList.add("is-error");
        input.setAttribute("aria-invalid", "true");
      } else {
        errorEl.textContent = "";
        errorEl.hidden = true;
        if (wrap) wrap.classList.remove("is-error");
        input.removeAttribute("aria-invalid");
      }
    }

    function clearErrors() {
      ["name", "email", "message"].forEach(function (field) { setFieldError(field, ""); });
    }

    function validate(values) {
      var errors = [];
      if (!values.name) errors.push({ field: "name", message: "Name is required." });
      if (!values.email) errors.push({ field: "email", message: "Email is required." });
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
        errors.push({ field: "email", message: "Please enter a valid email address." });
      }
      if (!values.message) errors.push({ field: "message", message: "Message is required." });
      return errors;
    }

    function setLoading(loading) {
      if (!submit) return;
      submit.disabled = loading;
      submit.classList.toggle("is-loading", loading);
      if (submitLabel) submitLabel.textContent = loading ? "Sending..." : "Send message";
    }

    ["name", "email", "message"].forEach(function (field) {
      var input = form.elements[field];
      if (!input) return;
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true") setFieldError(field, "");
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors();

      var values = {
        name: (form.elements.name.value || "").trim(),
        email: (form.elements.email.value || "").trim(),
        message: (form.elements.message.value || "").trim()
      };

      var errors = validate(values);
      if (errors.length) {
        errors.forEach(function (err) { setFieldError(err.field, err.message); });
        setStatus("Please fix the highlighted fields and try again.", "is-error");
        var firstInvalid = form.elements[errors[0].field];
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      setStatus("Sending...", "");
      setLoading(true);

      var isFile = window.location.protocol === "file:";

      function offline() {
        setLoading(false);
        setStatus(copy.offline || DEFAULT_OFFLINE, "is-success");
        form.reset();
      }

      if (isFile || typeof window.fetch !== "function") {
        // No server available on file:// — be honest and friendly about it.
        setLoading(false);
        setStatus(copy.offline || DEFAULT_OFFLINE, "is-success");
        return;
      }

      window
        .fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: values.name,
            email: values.email,
            message: values.message,
            page: window.location.pathname
          })
        })
        .then(function (response) {
          return response
            .json()
            .catch(function () { return {}; })
            .then(function (data) { return { response: response, data: data }; });
        })
        .then(function (result) {
          var response = result.response;
          var data = result.data;

          if (response.ok && data && data.ok !== false) {
            setLoading(false);
            setStatus(data.message || copy.success || DEFAULT_SUCCESS, "is-success");
            form.reset();
            return;
          }

          if (response.status === 422 && Array.isArray(data.errors)) {
            data.errors.forEach(function (err) { setFieldError(err.field, err.message); });
            setLoading(false);
            setStatus(data.error || "Please fix the highlighted fields and try again.", "is-error");
            return;
          }

          setLoading(false);
          setStatus(data && data.error ? data.error : copy.error || DEFAULT_ERROR, "is-error");
        })
        .catch(function () {
          // Network failure / no API (e.g. static host) — keep it friendly.
          offline();
        });
    });
  }

  /* ---------------------------------------------------------------------
     11. Render from data/content.json (with the inline HTML as fallback)
     --------------------------------------------------------------------- */
  function renderMetrics(stats) {
    var list = $(".metrics");
    if (!list || !Array.isArray(stats) || !stats.length) return;
    list.innerHTML = stats
      .map(function (m) {
        var raw = String(m.value == null ? "" : m.value);
        var numeric = /^\d+(?:\.\d+)?[+%]?$/.test(raw);
        if (!numeric) {
          return (
            '<div class="metric">' +
            '<dt class="metric__label">' + esc(m.label) + "</dt>" +
            '<dd class="metric__value metric__value--text">' + esc(raw) + "</dd>" +
            "</div>"
          );
        }
        var suffix = m.suffix || (raw.replace(/[\d.]/g, "") || "");
        var number = raw.replace(/[^\d.]/g, "");
        return (
          '<div class="metric">' +
          '<dt class="metric__label">' + esc(m.label) + "</dt>" +
          '<dd class="metric__value"><span class="count" data-count="' + esc(number) +
          '" data-suffix="' + esc(suffix) + '">' + esc(raw) + "</span></dd>" +
          "</div>"
        );
      })
      .join("");
  }

  function renderSkills(groups) {
    var grid = $("#skills-grid");
    if (!grid || !Array.isArray(groups) || !groups.length) return;
    grid.innerHTML = groups
      .map(function (group) {
        return (
          '<li class="skill-card reveal" data-skill="' + esc(group.id) + '">' +
          '<span class="skill-card__icon">' + icon(group.icon || "layers") + "</span>" +
          '<h3 class="skill-card__title">' + esc(group.title) + "</h3>" +
          '<p class="skill-card__text">' + esc(group.summary || "") + "</p>" +
          '<ul class="chips">' + (group.tools || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
          "</li>"
        );
      })
      .join("");
  }


  function renderProjects(projects) {
    var featuredWrap = $("#projects-featured");
    var gridWrap = $("#projects-grid");
    if (!Array.isArray(projects) || !projects.length) return;

    var featured = projects.filter(function (p) { return p.featured; });
    var rest = projects.filter(function (p) { return !p.featured; });

    if (featuredWrap && featured.length) {
      featuredWrap.innerHTML = featured
        .map(function (project, i) {
          var links = (project.links || [])
            .map(function (link) {
              return (
                '<a class="btn btn--small ' + (link.primary ? "btn--primary" : "btn--ghost") + '" href="' +
                esc(safeUrl(link.href)) + '" target="_blank" rel="noopener noreferrer">' +
                icon(link.icon || "github") + esc(link.label) + icon("external") +
                "</a>"
              );
            })
            .join("");
          var highlights = (project.highlights || [])
            .map(function (h) { return '<li>' + icon("check") + "<span>" + esc(h) + "</span></li>"; })
            .join("");
          return (
            '<article class="project project--featured reveal">' +
            '<div class="project__top">' +
            '<span class="project__status"><span class="badge__dot" aria-hidden="true"></span> ' + esc(project.status || "Active") + "</span>" +
            '<span class="project__index">0' + (i + 1) + "</span>" +
            "</div>" +
            '<h3 class="project__title">' + esc(project.name) + "</h3>" +
            '<p class="project__tagline">' + esc(project.tagline) + "</p>" +
            '<p class="project__text">' + esc(project.description) + "</p>" +
            (highlights ? '<ul class="check-list check-list--tight">' + highlights + "</ul>" : "") +
            '<ul class="chips chips--project">' + (project.tech || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
            (links ? '<div class="project__links">' + links + "</div>" : "") +
            "</article>"
          );
        })
        .join("");
    }

    if (gridWrap && rest.length) {
      gridWrap.innerHTML = rest
        .map(function (project) {
          var team = /team/i.test(project.status || "");
          var links = (project.links || [])
            .map(function (link) {
              return (
                '<a class="btn btn--small btn--ghost" href="' + esc(safeUrl(link.href)) + '" target="_blank" rel="noopener noreferrer">' +
                icon(link.icon || "github") + esc(link.label) + icon("external") + "</a>"
              );
            })
            .join("");
          return (
            '<article class="project reveal">' +
            '<h3 class="project__title project__title--sm">' + esc(project.name) + "</h3>" +
            (team ? '<span class="project__status project__status--team">' + esc(project.status) + "</span>" : "") +
            '<p class="project__tagline">' + esc(project.tagline) + "</p>" +
            '<p class="project__text">' + esc(project.description) + "</p>" +
            '<ul class="chips chips--project">' + (project.tech || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
            (links ? '<div class="project__links">' + links + "</div>" : "") +
            "</article>"
          );
        })
        .join("");
    }
  }

  function renderTimeline(items) {
    var timeline = $("#timeline");
    if (!timeline || !Array.isArray(items) || !items.length) return;
    timeline.innerHTML = items
      .map(function (item) {
        var points = (item.points || [])
          .map(function (point) { return "<li>" + icon("check") + "<span>" + esc(point) + "</span></li>"; })
          .join("");
        return (
          '<li class="timeline__item reveal">' +
          '<span class="timeline__marker" aria-hidden="true">' + icon(item.icon || "briefcase") + "</span>" +
          '<div class="timeline__card card">' +
          '<p class="timeline__date">' + icon("clock") + " " + esc(item.date) + "</p>" +
          '<h3 class="timeline__title">' + esc(item.title) + "</h3>" +
          '<p class="timeline__org">' + esc(item.org) + "</p>" +
          (points ? '<ul class="check-list check-list--tight">' + points + "</ul>" : "") +
          "</div>" +
          "</li>"
        );
      })
      .join("");
  }

  function renderRoadmap(learning) {
    var list = $(".roadmap__list");
    if (!list || !learning) return;
    var done = (learning.done || [])
      .map(function (item) {
        return '<li class="roadmap__item roadmap__item--done">' + icon("check") + "<span>" + esc(item) + "</span></li>";
      })
      .join("");
    var todo = (learning.inProgress || [])
      .map(function (item) {
        return '<li class="roadmap__item"><span class="roadmap__ring" aria-hidden="true"></span><span>' + esc(item) + "</span></li>";
      })
      .join("");
    list.innerHTML = done + todo;
  }

  function renderStats(github) {
    var grid = $("#stats-grid");
    if (!grid || !github || !Array.isArray(github.cards) || !github.cards.length) return;
    grid.innerHTML = github.cards
      .map(function (card, i) {
        var sizeClass = i === github.cards.length - 1 ? " stat-card--full" : "";
        return (
          '<figure class="stat-card' + sizeClass + ' reveal" data-fallback="' + esc(card.fallback || "") + '">' +
          '<img src="' + esc(safeUrl(card.src)) + '" alt="' + esc(card.label) + '" width="' + esc(card.width || 480) +
          '" height="' + esc(card.height || 195) + '" loading="lazy" decoding="async">' +
          '<figcaption data-fallback="' + esc(card.fallback || "") + '">' + esc(card.label) + "</figcaption>" +
          "</figure>"
        );
      })
      .join("");
  }

  function renderSocials(socials) {
    var list = $("#socials");
    if (!list || !Array.isArray(socials) || !socials.length) return;
    list.innerHTML = socials
      .map(function (s) {
        var isMail = /^mailto:/i.test(s.href || "");
        var attrs = isMail ? "" : ' target="_blank" rel="noopener noreferrer"';
        return (
          '<li><a class="social" href="' + esc(safeUrl(s.href)) + '"' + attrs +
          ' aria-label="' + esc(s.label + ": " + s.handle) + '">' + icon(s.icon || "mail") +
          "<span>" + esc(s.label) + "</span></a></li>"
        );
      })
      .join("");
  }

  /* content.json stores socials as { label, icon, url }; the renderer
     expects { label, handle, href }. Accept both shapes. */
  function normalizeSocials(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter(function (s) { return s && (s.href || s.url); })
      .map(function (s) {
        var label = s.label || s.name || "Link";
        return {
          label: label,
          handle: s.handle || label,
          href: s.href || s.url,
          icon: s.icon || "mail"
        };
      });
  }

  function applyContent(data) {
    if (!data || typeof data !== "object") return;

    if (data.meta) {
      if (data.meta.name) doc.title = data.meta.name + " — " + (data.meta.role || "AI Platform Engineer");
      var desc = $('meta[name="description"]');
      if (desc && data.meta.description) desc.setAttribute("content", data.meta.description);
      var resumeLinks = $$('a[href$=".pdf"]');
      resumeLinks.forEach(function (a) { if (data.meta.resume) a.setAttribute("href", data.meta.resume); });
    }

    if (data.hero) {
      renderMetrics(data.hero.stats || data.hero.metrics);
      if (data.hero.summary) {
        var summary = $(".hero__summary");
        if (summary) summary.textContent = data.hero.summary;
      }
    }

    if (data.skillGroups) renderSkills(data.skillGroups);
    if (data.projects) renderProjects(data.projects);
    if (data.timeline) renderTimeline(data.timeline);
    if (data.learning) renderRoadmap(data.learning);
    if (data.github) renderStats(data.github);
    if (data.socials) renderSocials(normalizeSocials(data.socials));

    if (data.contact) {
      var title = $("#contact-title");
      if (title && data.contact.heading) title.textContent = data.contact.heading;
      var blurb = $("#contact .contact__intro .section__lead");
      if (blurb && data.contact.blurb) blurb.textContent = data.contact.blurb;
    }

    if (data.footer && data.footer.note) {
      var note = $(".site-footer__note");
      if (note) note.textContent = data.footer.note;
    }

    // Re-bind dynamic behaviour to freshly rendered nodes.
    setupReveal();
    initMagnetic();
    initCounters();
    initPortraitTilt();
    initContactForm(data.contact);
  }

  function loadContent() {
    if (typeof window.fetch !== "function" || window.location.protocol === "file:") {
      // Keep the inline HTML fallback; just wire up behaviour.
      initContactForm(null);
      return;
    }

    window
      .fetch("data/content.json", { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        applyContent(data);
      })
      .catch(function () {
        initContactForm(null);
      });
  }

  /* ---------------------------------------------------------------------
     12. Boot
     --------------------------------------------------------------------- */
  function boot() {
    var year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());

    initHeader();
    initScrollProgress();
    initAnchors();
    initActiveNav();
    initImageFallbacks();
    setupReveal();
    initCounters();
    initMagnetic();
    initPortraitTilt();
    initContactForm(null);
    loadContent();
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
