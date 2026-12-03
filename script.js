/* =========================================================
   Ahnaf's Personal Profile — script.js
   Handles: dark/light theme, popups, mobile menu, nav style on scroll, active link
   highlighting, and scroll-in animations.
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const header    = document.getElementById("siteHeader");
  const navToggle = document.getElementById("navToggle");
  const navLinks  = document.getElementById("navLinks");
  const links     = document.querySelectorAll(".nav-link");
  const sections  = document.querySelectorAll("main section[id]");

  /* ---------- Theme button (dark is the default) ---------- */
  const root        = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const themeMeta   = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    if (themeMeta) themeMeta.setAttribute("content", theme === "dark" ? "#050818" : "#f5f8ff"); // browser bar color
  }

  applyTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");

  themeToggle.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem("theme", next); } catch (e) {} // remember the choice
  });

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  navToggle.addEventListener("click", () => {
    setMenu(!navLinks.classList.contains("is-open"));
  });

  // Close the menu after tapping a link
  links.forEach((link) => link.addEventListener("click", () => setMenu(false)));

  // Close the menu with the Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });

  // Close the menu if the screen becomes wide again
  window.addEventListener("resize", () => {
    if (window.innerWidth > 720) setMenu(false);
  });

  /* ---------- Darker navbar after scrolling ---------- */
  function onScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 20);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Navigation: exact smooth scroll + active link ---------- */
  const NAV_OFFSET = 100;   // space kept under the navbar when a section opens (change if you like)
  const reduceMotionNav = window.matchMedia("(prefers-reduced-motion: reduce)");
  let scrollLockUntil = 0;  // pauses the highlight while a click-scroll is running

  // Where to scroll so the section heading sits just under the navbar
  function sectionTop(section) {
    if (section.id === "home") return 0;
    const pad = parseFloat(getComputedStyle(section).paddingTop) || 0;
    return section.getBoundingClientRect().top + window.scrollY + pad - NAV_OFFSET;
  }

  function setActive(id) {
    links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === "#" + id));
  }

  // Highlight the link of the section that is currently in view
  function updateActive() {
    if (performance.now() < scrollLockUntil) return;
    const probe = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0];
    sections.forEach((s) => {
      if (s.getBoundingClientRect().top + window.scrollY <= probe) current = s;
    });
    setActive(current.id);
  }

  // Every in-page link (menu, logo, hero buttons)
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href").slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      setActive(id);                                   // highlight right away
      scrollLockUntil = performance.now() + 1300;
      setTimeout(() => { scrollLockUntil = 0; updateActive(); }, 1350);
      window.scrollTo({
        top: Math.max(0, sectionTop(target)),
        behavior: reduceMotionNav.matches ? "auto" : "smooth",
      });
      try { history.replaceState(null, "", "#" + id); } catch (err) {}
    });
  });

  let navTicking = false;
  window.addEventListener("scroll", () => {
    if (navTicking) return;
    navTicking = true;
    requestAnimationFrame(() => { navTicking = false; updateActive(); });
  }, { passive: true });
  window.addEventListener("resize", updateActive);
  updateActive();

  /* ---------- Popups (About Me cards + institution info) ---------- */
  // Reusable helper: open/close with animation, X button, click outside, Escape key.
  function createModal(modalEl, onOpen) {
    const dialog   = modalEl.querySelector(".modal-dialog");
    const closeBtn = modalEl.querySelector(".modal-close");
    let lastFocused = null;

    function open(trigger) {
      lastFocused = trigger;
      if (onOpen) onOpen(trigger);
      dialog.scrollTop = 0;
      modalEl.classList.add("is-open");
      modalEl.setAttribute("aria-hidden", "false");
      document.documentElement.classList.add("modal-open");
      closeBtn.focus({ preventScroll: true });
    }

    function close() {
      if (!modalEl.classList.contains("is-open")) return;
      modalEl.classList.remove("is-open");
      modalEl.setAttribute("aria-hidden", "true");
      document.documentElement.classList.remove("modal-open");
      if (lastFocused) lastFocused.focus({ preventScroll: true });
    }

    // X button or click outside the popup
    modalEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) close();
    });

    document.addEventListener("keydown", (e) => {
      if (!modalEl.classList.contains("is-open")) return;
      if (e.key === "Escape") close();                                // Escape closes the popup
      if (e.key === "Tab") { e.preventDefault(); closeBtn.focus(); }  // keep keyboard focus inside
    });

    return { open, close };
  }

  // About Me: fill the popup from the card that was clicked
  const aboutModal = createModal(document.getElementById("aboutModal"), (card) => {
    document.getElementById("modalIcon").innerHTML    = card.querySelector(".about-icon").innerHTML;
    document.getElementById("modalTitle").textContent = card.querySelector(".about-card-title").textContent;
    document.getElementById("modalSub").textContent   = card.querySelector(".about-card-sub").textContent;
    document.getElementById("modalText").textContent  = card.dataset.text;
    document.getElementById("aboutModal").style.setProperty("--c-rgb", card.style.getPropertyValue("--c-rgb")); // popup uses the card's color
  });
  document.querySelectorAll(".about-card").forEach((card) => {
    card.addEventListener("click", () => aboutModal.open(card));
  });

  // Education: institution info popup
  const eduModal = createModal(document.getElementById("eduModal"));
  document.getElementById("eduInfoBtn").addEventListener("click", (e) => eduModal.open(e.currentTarget));

  /* ---------- Cursor glow (desktop with a mouse only) ---------- */
  const fx = document.getElementById("cursorFx");
  const mouseOnly = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (fx && mouseOnly.matches) {
    const glowMain = fx.querySelector(".cursor-glow-main");
    const glowCore = fx.querySelector(".cursor-glow-core");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Things that make the glow stronger when the mouse is over them
    const HOT = "a, button, [role='button'], .btn, .nav-link, .about-card, .edu-item, .edu-hero, .glass";

    let tx = 0, ty = 0;   // mouse position
    let mx = 0, my = 0;   // big glow position (follows slowly = soft trail)
    let cx = 0, cy = 0;   // small bright core (follows faster)
    let rafId = 0;
    let placed = false;

    function frame() {
      const slow = reduceMotion.matches ? 1 : 0.08;   // lower number = longer trail
      const fast = reduceMotion.matches ? 1 : 0.22;
      mx += (tx - mx) * slow;  my += (ty - my) * slow;
      cx += (tx - cx) * fast;  cy += (ty - cy) * fast;
      glowMain.style.transform = "translate3d(" + mx.toFixed(1) + "px," + my.toFixed(1) + "px,0)";
      glowCore.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";

      // Stop the animation loop once the glow has caught up (saves CPU/GPU)
      const settled = Math.abs(tx - mx) < 0.2 && Math.abs(ty - my) < 0.2;
      rafId = settled ? 0 : requestAnimationFrame(frame);
    }

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;          // ignore touch and pen
      tx = e.clientX;  ty = e.clientY;
      if (!placed) { mx = cx = tx; my = cy = ty; placed = true; }   // first move: appear under the cursor
      fx.classList.add("is-on");                      // fade in
      if (!rafId) rafId = requestAnimationFrame(frame);
    }, { passive: true });

    document.addEventListener("mouseover", (e) => {
      fx.classList.toggle("is-hot", !!e.target.closest(HOT));
    });

    // Mouse left the window: fade out
    document.addEventListener("mouseout", (e) => {
      if (!e.relatedTarget) fx.classList.remove("is-on", "is-hot");
    });
  }

  /* ---------- Animate elements when they scroll into view ---------- */
  const revealItems = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target); // animate only once
          }
        });
      },
      { threshold: 0.15 }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    // Older browsers: just show everything
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }
});
