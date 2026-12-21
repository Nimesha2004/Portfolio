/* =====================================================
   script.js — Navigation / page switching on button click
   
   ===================================================== */

// All pages (sections) and menu buttons
const pages = document.querySelectorAll('.page');
const menuButtons = document.querySelectorAll('.menu-btn');

// Here are English comment options for that function, matching your script.js style:
function showPage(pageId) {
  const target = document.getElementById(pageId);
  if (!target) pageId = 'home';   //If the name is unknown, go to Home

  pages.forEach(function (page) {
    page.classList.toggle('active', page.id === pageId);
  });
  menuButtons.forEach(function (btn) {
    const isActive = btn.dataset.page === pageId;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
      // On phones the menu scrolls sideways: keep the active button in view
      const nav = btn.parentNode;
      if (nav && nav.scrollTo && nav.scrollWidth > nav.clientWidth) {
        nav.scrollTo({ left: btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' });
      }
    }
    else { btn.removeAttribute('aria-current'); }
  });

  // Add #about (etc.) to the browser address bar so the same page stays open on refresh
  history.replaceState(null, '', '#' + pageId);

  // Show the new page from the top (or Scroll to the top when opening the new page)
  const shown = document.getElementById(pageId);
  if (shown) { shown.scrollTop = 0; }
  window.scrollTo(0, 0);
}

// Clicking any button with data-page navigates to that page
document.querySelectorAll('[data-page]').forEach(function (el) {
  el.addEventListener('click', function () {
    showPage(el.dataset.page);
  });
});

// Buttons on the Projects page to switch between "AI & ML" and "Game Development"
const tabButtons = document.querySelectorAll('.switch-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

function showTab(tabName) {
  tabButtons.forEach(function (btn) {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  tabPanels.forEach(function (panel) {
    panel.classList.toggle('active', panel.id === 'tab-' + tabName);
  });
}

tabButtons.forEach(function (btn) {
  btn.addEventListener('click', function () {
    showTab(btn.dataset.tab);
  });
});

// On first load: if the URL has a hash like #about, open that page; otherwise, open Home
const startPage = window.location.hash.replace('#', '') || 'home';
showPage(startPage);
showTab('ai');

// ===== Enlarge a photo when clicked (project / certificate / award photos) =====
const lightbox = document.getElementById('lightbox');
const lightboxImg = lightbox.querySelector('img');

function openPhoto(shot) {
  const img = shot.querySelector('img');
  // If the photo hasn't been added yet (if it's only a placeholder), do nothing
  if (!img || img.style.display === 'none' || !img.naturalWidth) return;
  lightboxImg.src = img.currentSrc || img.src;
  lightboxImg.alt = img.alt;
  lightbox.hidden = false;
  lightbox.querySelector('.lb-close').focus();
}

function closePhoto() {
  lightbox.hidden = true;
  lightboxImg.removeAttribute('src');
}

document.addEventListener('click', function (e) {
  const shot = e.target.closest('.shot');
  if (shot) { openPhoto(shot); return; }
  if (e.target === lightbox || e.target.closest('.lb-close')) { closePhoto(); }
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && !lightbox.hidden) { closePhoto(); }
});

// ===== Certificate / Award items: automatically loads the photo or PDF from data-file =====
// (admin.js also uses this function)
function enhanceCertItem(item) {
  const file = item.dataset.file || '';
  const info = item.querySelector('.cert-info');
  const heading = item.querySelector('h4');
  const title = heading ? heading.textContent : 'Certificate';
  const isPdf = /\.pdf$/i.test(file.split('?')[0]);
  let thumb = null;

  if (file && isPdf) {
    // If it's a PDF: show a "PDF" badge/box, and open it in a new tab when clicked
    thumb = document.createElement('a');
    thumb.className = 'shot pdf';
    thumb.href = file;
    thumb.target = '_blank';
    thumb.rel = 'noopener noreferrer';
    thumb.setAttribute('aria-label', 'Open PDF: ' + title);
    const isAnthropic = !!item.querySelector('.chip-anthropic');
    if (isAnthropic) thumb.classList.add('anthropic');
    // Optional: put the official logo file at images/anthropic-logo.png and it shows here automatically
    thumb.innerHTML =
      (isAnthropic ? '<img class="brand-logo" src="images/anthropic-logo.png" alt="" onerror="this.remove()">' : '') +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>' +
      '<b>' + (isAnthropic ? 'ANTHROPIC' : 'PDF') + '</b><span>Click to open PDF</span>';
  } else if (file) {
    // Screenshot / photo: opens in a larger view when clicked
    thumb = document.createElement('figure');
    thumb.className = 'shot';
    thumb.innerHTML = '<span>Screenshot</span>';
    const img = document.createElement('img');
    img.alt = title;
    img.onerror = function () { thumb.classList.add('missing'); img.style.display = 'none'; };
    img.src = file;
    thumb.appendChild(img);
  } else {
    item.classList.add('no-file');
  }
  if (thumb) item.insertBefore(thumb, info);

  // Buttons: "Open PDF" for PDFs, "Verify online" if data-link is present
  const links = document.createElement('div');
  links.className = 'links cert-links';
  function addLink(text, href) {
    const a = document.createElement('a');
    a.className = 'link-btn';
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = text;
    links.appendChild(a);
  }
  if (file && isPdf) addLink('Open PDF', file);
  if (item.dataset.link) addLink('Verify online', item.dataset.link);
  if (links.children.length) info.appendChild(links);
}

document.querySelectorAll('.cert-item[data-file]').forEach(enhanceCertItem);
