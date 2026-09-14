document.addEventListener("DOMContentLoaded", () => {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";

  document.querySelectorAll(".nav-links a").forEach((link) => {
    if (link.getAttribute("href") === currentPage) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", isOpen);
      menuButton.textContent = isOpen ? "×" : "☰";
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.textContent = "☰";
      });
    });
  }

  // IntersectionObserver for reveal elements
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05 }
    );

    window.observeReveals = function() {
      document.querySelectorAll(".reveal:not(.visible)").forEach((element) => observer.observe(element));
    };

    window.observeReveals();
    // Safety fallback: reveal all elements after 350ms
    setTimeout(() => {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
    }, 350);
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
  }

  // Dynamic Home Page Data
  const homeFeaturedGrid = document.getElementById('home-featured-grid');
  const homeCategoryGrid = document.getElementById('home-category-grid');

  if (homeFeaturedGrid && typeof EventsAPI !== 'undefined') {
    EventsAPI.getEvents({ limit: 3, upcomingOnly: true })
      .then((events) => {
        if (events && events.length) {
          homeFeaturedGrid.innerHTML = EventUI.renderEventCards(events);
          if (window.observeReveals) window.observeReveals();
        }
      })
      .catch((err) => console.warn('[Home Events]', err));
  }

  if (homeCategoryGrid && typeof EventsAPI !== 'undefined') {
    EventsAPI.getCategoryEventCounts()
      .then((categories) => {
        if (categories && categories.length) {
          homeCategoryGrid.innerHTML = categories.slice(0, 4).map((c) => {
            const slug = EventsAPI.slugify(c.name);
            const icon = EventUI.getCategoryIcon(c.name);
            const count = c.event_count || 0;
            return `
              <a class="category-card reveal visible" href="events.html?category=${encodeURIComponent(slug)}">
                <span class="category-icon">${icon}</span>
                <div>
                  <h3>${EventUI.escapeHtml(c.name)}</h3>
                  <p>${count === 1 ? '1 event' : count + ' events'}</p>
                </div>
                <span>↗</span>
              </a>
            `;
          }).join('');
          if (window.observeReveals) window.observeReveals();
        }
      })
      .catch((err) => console.warn('[Home Categories]', err));
  }

  // 3D Perspective Mouse Micro-Interactions
  document.addEventListener('mousemove', (e) => {
    const showcases = document.querySelectorAll('.event-showcase, .event-card, .category-feature-card');
    showcases.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        const rotateX = (-y / rect.height) * 8;
        const rotateY = (x / rect.width) * 8;
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
      }
    });
  });

  document.addEventListener('mouseleave', () => {
    document.querySelectorAll('.event-card, .category-feature-card').forEach((card) => {
      card.style.transform = '';
    });
  }, true);
});
