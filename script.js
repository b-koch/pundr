(() => {
  'use strict';

  // Mobile Navigation & Dropdown-Menüs (Erwachsene / Pädiatrie)
  const navToggle = document.querySelector('[data-nav-toggle]');
  const mainNav = document.querySelector('[data-main-nav]');
  const dropdowns = Array.from(document.querySelectorAll('[data-dropdown]'));
  const desktopHoverMQ = window.matchMedia('(min-width: 961px) and (hover: hover)');

  function setDropdownOpen(dd, open) {
    const btn = dd.querySelector('[data-dropdown-toggle]');
    const menu = dd.querySelector('[data-dropdown-menu]');
    if (!btn || !menu) return;
    btn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  }

  function closeAllDropdowns(except = null) {
    dropdowns.forEach(dd => {
      if (dd !== except) setDropdownOpen(dd, false);
    });
  }

  function closeMobileNav() {
    if (!mainNav || !mainNav.classList.contains('is-open')) return;
    mainNav.classList.remove('is-open');
    closeAllDropdowns();
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.textContent = '☰';
    }
  }

  dropdowns.forEach(dd => {
    const btn = dd.querySelector('[data-dropdown-toggle]');
    const menu = dd.querySelector('[data-dropdown-menu]');
    if (!btn || !menu) return;

    btn.addEventListener('click', e => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeAllDropdowns(dd);
      setDropdownOpen(dd, willOpen);
    });

    dd.addEventListener('pointerenter', () => {
      if (desktopHoverMQ.matches) {
        closeAllDropdowns(dd);
        setDropdownOpen(dd, true);
      }
    });

    dd.addEventListener('pointerleave', () => {
      if (desktopHoverMQ.matches) {
        setDropdownOpen(dd, false);
      }
    });

    dd.addEventListener('focusout', e => {
      if (!dd.contains(e.relatedTarget)) {
        setDropdownOpen(dd, false);
      }
    });
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('[data-dropdown]')) {
      closeAllDropdowns();
    }
  });

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      const open = mainNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.textContent = open ? '✕' : '☰';
      if (!open) closeAllDropdowns();
    });
    mainNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        closeAllDropdowns();
        closeMobileNav();
      });
    });
  }

  // Fachbereich-Tabs (Krankheitsbilder) mit Tastaturnavigation
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function activateTab(tab, focusTab = false) {
    if (!tab) return;
    const targetId = tab.getAttribute('aria-controls');
    tabs.forEach(t => {
      const isSelected = t === tab;
      t.setAttribute('aria-selected', String(isSelected));
      t.tabIndex = isSelected ? 0 : -1;
    });
    panels.forEach(p => {
      p.hidden = p.id !== targetId;
    });
    if (focusTab) tab.focus();
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); activateTab(tabs[(idx + 1) % tabs.length], true); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); activateTab(tabs[(idx - 1 + tabs.length) % tabs.length], true); }
      if (e.key === 'Home')       { e.preventDefault(); activateTab(tabs[0], true); }
      if (e.key === 'End')        { e.preventDefault(); activateTab(tabs[tabs.length - 1], true); }
    });
  });

  // Links mit data-open-tab wechseln direkt zum passenden Fachbereich-Tab
  document.querySelectorAll('[data-open-tab]').forEach(link => {
    link.addEventListener('click', () => {
      const tabId = link.getAttribute('data-open-tab');
      const targetTab = document.getElementById(tabId);
      if (targetTab) activateTab(targetTab);
    });
  });

  // Links auf #gruppentherapie öffnen den aufklappbaren Gruppenbereich automatisch
  const groupsDisclosure = document.getElementById('gruppentherapie');
  function openGroupsIfNeeded() {
    if (groupsDisclosure && groupsDisclosure.tagName === 'DETAILS') {
      groupsDisclosure.open = true;
    }
  }
  document.querySelectorAll('[data-open-groups], a[href="#gruppentherapie"]').forEach(link => {
    link.addEventListener('click', () => {
      openGroupsIfNeeded();
    });
  });
  if (window.location.hash === '#gruppentherapie') {
    openGroupsIfNeeded();
  }
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#gruppentherapie') {
      openGroupsIfNeeded();
    }
  });

  // Filter für Gruppentherapie (synchronisiert Karten & Wochenplan)
  let activeLoc = 'alle';
  let activeDay = 'alle';

  const groupCards = Array.from(document.querySelectorAll('[data-group-card]'));
  const scheduleRows = Array.from(document.querySelectorAll('[data-schedule-row]'));
  const scheduleWrap = document.querySelector('.schedule-wrap');
  const scheduleDays = document.querySelector('[data-schedule-days]');
  const emptyCards = document.querySelector('[data-empty-groups]');
  const emptyTable = document.querySelector('[data-empty-table]');
  const filterCount = document.querySelector('[data-filter-count]');

  function formatShortLocation(raw) {
    // "Friedrichshain · Bänschstr. 42, 10247 Berlin" -> "Bänschstr. 42, Friedrichshain"
    const parts = raw.split('·').map(s => s.trim());
    if (parts.length === 2) {
      const street = parts[1].split(',')[0].trim();
      return `${street}, ${parts[0]}`;
    }
    return raw;
  }

  function renderMobileDayCards(rows) {
    if (!scheduleDays) return;
    scheduleDays.innerHTML = '';

    const byDay = new Map();
    rows.forEach(row => {
      const cells = row.querySelectorAll('td');
      const day = cells[0].textContent.trim();
      const time = cells[1].textContent.trim().replace(/\s*Uhr$/, '');
      const group = cells[2].textContent.trim();
      const loc = formatShortLocation(cells[3].textContent.trim());

      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push({ time, group, loc });
    });

    byDay.forEach((items, day) => {
      const card = document.createElement('div');
      card.className = 'day-card';

      const heading = document.createElement('h4');
      heading.className = 'day-card__title';
      heading.textContent = day;
      card.appendChild(heading);

      const list = document.createElement('ul');
      list.className = 'day-card__list';

      const uniqueLocs = [...new Set(items.map(i => i.loc))];

      items.forEach(item => {
        const li = document.createElement('li');
        li.className = 'day-card__item';

        const timeEl = document.createElement('span');
        timeEl.className = 'day-card__time';
        timeEl.textContent = `${item.time} Uhr`;

        const groupEl = document.createElement('span');
        groupEl.className = 'day-card__group';
        groupEl.textContent = item.group;

        li.append(timeEl, groupEl);

        if (uniqueLocs.length > 1) {
          const locEl = document.createElement('span');
          locEl.className = 'day-card__loc';
          locEl.textContent = item.loc;
          li.appendChild(locEl);
        }

        list.appendChild(li);
      });

      card.appendChild(list);

      if (uniqueLocs.length === 1) {
        const footerLoc = document.createElement('p');
        footerLoc.className = 'day-card__footer-loc';
        footerLoc.textContent = uniqueLocs[0];
        card.appendChild(footerLoc);
      }

      scheduleDays.appendChild(card);
    });
  }

  function applyGroupFilters() {
    let visibleCards = 0;
    groupCards.forEach(card => {
      const slots = Array.from(card.querySelectorAll('[data-slot]'));
      let cardHasMatch = false;
      slots.forEach(slot => {
        const sLoc = slot.getAttribute('data-loc');
        const sDay = slot.getAttribute('data-day');
        const match = (activeLoc === 'alle' || sLoc === activeLoc) &&
                      (activeDay === 'alle' || sDay === activeDay);
        slot.classList.toggle('is-dimmed', !match);
        if (match) cardHasMatch = true;
      });
      card.classList.toggle('is-hidden', !cardHasMatch);
      if (cardHasMatch) visibleCards++;
    });

    const matchingRows = [];
    scheduleRows.forEach(row => {
      const rLoc = row.getAttribute('data-loc');
      const rDay = row.getAttribute('data-day');
      const match = (activeLoc === 'alle' || rLoc === activeLoc) &&
                    (activeDay === 'alle' || rDay === activeDay);
      row.classList.toggle('is-hidden', !match);
      if (match) matchingRows.push(row);
    });

    const visibleRows = matchingRows.length;

    // Variante A: Kompakten Wochenplan bei einzelnem Wochentag ausblenden
    if (scheduleWrap) {
      scheduleWrap.hidden = activeDay !== 'alle';
    }

    renderMobileDayCards(matchingRows);

    if (emptyCards) emptyCards.classList.toggle('is-visible', visibleCards === 0);
    if (emptyTable) emptyTable.classList.toggle('is-visible', visibleRows === 0);
    if (filterCount) {
      filterCount.textContent = visibleRows === 1 ? '1 Termin angezeigt' : `${visibleRows} Termine angezeigt`;
    }
  }

  document.querySelectorAll('[data-filter-loc]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeLoc = btn.getAttribute('data-filter-loc');
      document.querySelectorAll('[data-filter-loc]').forEach(b => b.classList.toggle('is-active', b === btn));
      applyGroupFilters();
    });
  });

  document.querySelectorAll('[data-filter-day]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeDay = btn.getAttribute('data-filter-day');
      document.querySelectorAll('[data-filter-day]').forEach(b => b.classList.toggle('is-active', b === btn));
      applyGroupFilters();
    });
  });

  applyGroupFilters();

  // Schlanke native Lightbox für Praxisbilder & Lagepläne
  const lightbox = document.querySelector('[data-lightbox]');
  const lbImg = document.querySelector('[data-lightbox-img]');
  const lbCap = document.querySelector('[data-lightbox-caption]');
  const lbClose = document.querySelector('[data-lightbox-close]');
  let lastTrigger = null;

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lbImg) lbImg.removeAttribute('src');
    if (lastTrigger) lastTrigger.focus();
  }

  document.querySelectorAll('[data-zoom]').forEach(trigger => {
    trigger.addEventListener('click', () => {
      if (!lightbox || !lbImg) return;
      lastTrigger = trigger;
      lbImg.src = trigger.getAttribute('data-zoom');
      lbImg.alt = trigger.getAttribute('data-caption') || '';
      if (lbCap) lbCap.textContent = trigger.getAttribute('data-caption') || '';
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      if (lbClose) lbClose.focus();
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const openDD = dropdowns.find(dd => {
        const m = dd.querySelector('[data-dropdown-menu]');
        return m && !m.hidden;
      });
      if (openDD) {
        const btn = openDD.querySelector('[data-dropdown-toggle]');
        setDropdownOpen(openDD, false);
        if (btn) btn.focus();
      }
      if (lightbox && lightbox.classList.contains('is-open')) closeLightbox();
      closeMobileNav();
    }
  });
  // Lageplan-Klick öffnet Google Maps
  document.querySelectorAll('a[data-maps-link]').forEach(link => {
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isAndroid = /Android/i.test(navigator.userAgent);
    const address = link.getAttribute('href')
      .replace(/^https:\/\/maps\.google\.com\/maps\?daddr=/, '');

    if (isAndroid) {
      // Öffnet Google Maps App (oder andere installierte Karten-App)
      link.href = 'geo:0,0?q=' + encodeURIComponent(address);
    } else if (isIOS) {
      // Wenn Google Maps installiert ist, App öffnen, sonst Webseite
      link.href = 'comgooglemaps://?daddr=' + encodeURIComponent(address)
        + '&fallbackUrl=' + encodeURIComponent(link.href);
    }
  });
})();
