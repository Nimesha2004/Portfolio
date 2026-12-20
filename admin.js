/* =====================================================
   ADMIN.JS  -  password eken login wela site eken projects / certificates add, edit, delete karana kotasa
   Data thiyenne Supabase (online database) eke. Setup: ADMIN-SETUP.txt
   ===================================================== */
(function () {
  const cfg = window.PORTFOLIO_CONFIG || {};
  const BUCKET = 'portfolio-files';
  const hasConfig = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  const hasLibrary = !!(window.supabase && window.supabase.createClient);
  const sb = hasConfig && hasLibrary ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  let isAdmin = false;
  let items = [];

  const $ = function (id) { return document.getElementById(id); };
  const dlg = $('admin-dialog');
  const views = ['setup', 'login', 'project', 'cert'];

  /* ---------- Helper functions ---------- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Accepts the link only if it uses http or https
  function parseUrl(value) {
    const v = (value || '').trim();
    if (!v) return { ok: true, value: '' };
    try {
      const u = new URL(v);
      if (u.protocol === 'https:' || u.protocol === 'http:') return { ok: true, value: u.href };
    } catch (e) { /*return false */ }
    return { ok: false, value: '' };
  }

  function message(text, good) {
    const m = $('admin-msg');
    m.textContent = text || '';
    m.classList.toggle('ok', !!good);
  }

  function showView(name) {
    views.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    message('');
    if (!dlg.open) dlg.showModal();
  }

  function closeDialog() { if (dlg.open) dlg.close(); }

  /* ---------- Card / item rendering section---------- */
  function adminTools(id) {
    const box = el('div', 'admin-tools');
    const edit = el('button', 'mini-btn', 'Edit');
    edit.type = 'button'; edit.dataset.act = 'edit'; edit.dataset.id = id;
    const del = el('button', 'mini-btn danger', 'Delete');
    del.type = 'button'; del.dataset.act = 'delete'; del.dataset.id = id;
    box.appendChild(edit); box.appendChild(del);
    return box;
  }

  function linkButton(text, href, extraClass) {
    const a = el('a', 'link-btn' + (extraClass ? ' ' + extraClass : ''), text);
    a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
    return a;
  }

  function buildProjectCard(it) {
    const card = el('article', 'card');
    card.dataset.dyn = it.id;

    if (it.file_url) {
      const fig = el('figure', 'shot');
      fig.appendChild(el('span', null, 'Project photo'));
      const img = document.createElement('img');
      img.alt = it.title; img.src = it.file_url;
      img.onerror = function () { fig.classList.add('missing'); img.style.display = 'none'; };
      fig.appendChild(img);
      card.appendChild(fig);
    }

    const chips = { ai: ['chip chip-ai', 'AI / ML'], game: ['chip chip-game', 'Game'], uni: ['chip chip-uni', 'University'] };
    const c = chips[it.category] || chips.ai;
    card.appendChild(el('span', c[0], c[1]));

    const h3 = el('h3');
    const main = it.github_url || it.live_url;
    if (main) {
      const a = el('a', 'title-link', it.title);
      a.href = main; a.target = '_blank'; a.rel = 'noopener noreferrer';
      h3.appendChild(a);
    } else {
      h3.textContent = it.title;
    }
    card.appendChild(h3);

    if (it.description) card.appendChild(el('p', 'desc', it.description));
    if (it.tools) card.appendChild(el('small', null, it.tools));

    const links = el('div', 'links');
    if (it.github_url) links.appendChild(linkButton('GitHub', it.github_url));
    if (it.live_url) links.appendChild(linkButton('Live demo', it.live_url, 'live'));
    links.appendChild(adminTools(it.id));
    card.appendChild(links);
    return card;
  }

  function buildCertItem(it) {
    const art = el('article', 'cert-item');
    art.dataset.dyn = it.id;
    if (it.file_url) art.dataset.file = it.file_url;
    if (it.verify_url) art.dataset.link = it.verify_url;

    const info = el('div', 'cert-info');
    const chips = { certificate: ['chip chip-ai', 'Certificate'], anthropic: ['chip chip-anthropic', 'Anthropic'], award: ['chip chip-game', 'Award'] };
    const c = chips[it.category] || chips.certificate;
    info.appendChild(el('span', c[0], c[1]));
    info.appendChild(el('h4', null, it.title));
    const meta = [it.issuer, it.year].filter(Boolean).join(' · ');
    if (meta) info.appendChild(el('p', null, meta));
    art.appendChild(info);

    enhanceCertItem(art);               // function in script.js (PDF / photo thumbnail)
    info.appendChild(adminTools(it.id)); // Edit / Delete (Visible to admin only)
    return art;
  }

  const projectBoxes = { ai: '#tab-ai .cards', game: '#tab-game .cards', uni: '#tab-uni .cards' };

  function render() {
    document.querySelectorAll('[data-dyn]').forEach(function (n) { n.remove(); });
    items.forEach(function (it) {
      let box, node;
      if (it.kind === 'project') {
        box = document.querySelector(projectBoxes[it.category]);
        node = buildProjectCard(it);
      } else {
        box = document.querySelector(it.category === 'award' ? '#award-list' : '#cert-list');
        node = buildCertItem(it);
      }
      if (box && node) box.appendChild(node);
    });
    document.body.classList.toggle('is-admin', isAdmin);
    $('admin-bar').hidden = !isAdmin;
  }

  async function loadItems() {
    if (!sb) return;
    const res = await sb.from('items').select('*').order('created_at', { ascending: true });
    if (res.error) { console.warn('Could not load items:', res.error.message); return; }
    items = res.data || [];
    render();
  }

  /* ---------- File upload ---------- */
  async function uploadFile(file, allowPdf) {
    if (!file) return null;
    const ext = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const isImage = file.type.indexOf('image/') === 0;
    const isPdf = file.type === 'application/pdf' || ext === 'pdf';
    if (!(isImage || (allowPdf && isPdf))) {
      throw new Error(allowPdf ? 'Please upload only a photo (jpg / png) or a PDF file.' : 'Please upload only a photo (jpg / png).');
    }
    if (file.size > 10 * 1024 * 1024) throw new Error('The file is larger than 10MB. Please choose a smaller one.');
    const path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + (ext || (isPdf ? 'pdf' : 'jpg'));
    const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: isPdf ? 'application/pdf' : file.type, cacheControl: '3600' });
    if (up.error) throw up.error;
    const pub = sb.storage.from(BUCKET).getPublicUrl(path);
    return { file_url: pub.data.publicUrl, file_path: path };
  }

  async function removeFile(path) {
    if (path) await sb.storage.from(BUCKET).remove([path]);
  }

  /* ---------- Save (add / edit) ---------- */
  async function saveItem(row, id, fileInput, allowPdf, oldItem) {
    const uploaded = await uploadFile(fileInput.files[0], allowPdf);
    if (uploaded) Object.assign(row, uploaded);
    let res;
    if (id) res = await sb.from('items').update(row).eq('id', id);
    else res = await sb.from('items').insert(row);
    if (res.error) {
      if (uploaded) await removeFile(uploaded.file_path);   // If saving fails, remove the uploaded file
      throw res.error;
    }
    if (uploaded && oldItem && oldItem.file_path) await removeFile(oldItem.file_path);
  }

  function findItem(id) { return items.find(function (x) { return x.id === id; }); }

  function friendly(err) {
    const t = (err && err.message) || String(err);
    if (/row-level security|permission|not allowed|JWT/i.test(t)) return 'No permission. Log out and sign back in (using the owner email).';
    return t;
  }

  /* ---------- Project form ---------- */
  function openProjectForm(it) {
    $('view-project').reset();
    $('p-id').value = it ? it.id : '';
    $('p-heading').textContent = it ? 'Edit project' : 'Add project';
    $('p-submit').textContent = it ? 'Save changes' : 'Save project';
    $('p-filenote').hidden = !(it && it.file_url);
    if (it) {
      $('p-category').value = it.category;
      $('p-title').value = it.title || '';
      $('p-desc').value = it.description || '';
      $('p-tools').value = it.tools || '';
      $('p-github').value = it.github_url || '';
      $('p-live').value = it.live_url || '';
    }
    showView('project');
  }

  $('view-project').addEventListener('submit', async function (e) {
    e.preventDefault();
    const gh = parseUrl($('p-github').value);
    const live = parseUrl($('p-live').value);
    if (!gh.ok || !live.ok) { message('The link must start with https://'); return; }
    const id = $('p-id').value;
    const row = {
      kind: 'project',
      category: $('p-category').value,
      title: $('p-title').value.trim(),
      description: $('p-desc').value.trim(),
      tools: $('p-tools').value.trim(),
      github_url: gh.value,
      live_url: live.value
    };
    if (!row.title) { message('Enter the project name.'); return; }
    const btn = $('p-submit');
    btn.disabled = true; message('Saving...', true);
    try {
      await saveItem(row, id, $('p-file'), false, id ? findItem(id) : null);
      await loadItems();
      closeDialog();
    } catch (err) {
      message('Could not save: ' + friendly(err));
    } finally { btn.disabled = false; }
  });

  /* ---------- Certificate / Award form ---------- */
  function openCertForm(it) {
    $('view-cert').reset();
    $('c-id').value = it ? it.id : '';
    $('c-heading').textContent = it ? 'Edit certificate / award' : 'Add certificate / award';
    $('c-submit').textContent = it ? 'Save changes' : 'Save';
    $('c-filenote').hidden = !(it && it.file_url);
    if (it) {
      $('c-category').value = it.category;
      $('c-title').value = it.title || '';
      $('c-issuer').value = it.issuer || '';
      $('c-year').value = it.year || '';
      $('c-verify').value = it.verify_url || '';
    }
    showView('cert');
  }

  $('view-cert').addEventListener('submit', async function (e) {
    e.preventDefault();
    const verify = parseUrl($('c-verify').value);
    if (!verify.ok) { message('The link must start with https://.'); return; }
    const id = $('c-id').value;
    const row = {
      kind: 'certificate',
      category: $('c-category').value,
      title: $('c-title').value.trim(),
      issuer: $('c-issuer').value.trim(),
      year: $('c-year').value.trim(),
      verify_url: verify.value
    };
    if (!row.title) { message('Name is required.'); return; }
    const btn = $('c-submit');
    btn.disabled = true; message('Saving...', true);
    try {
      await saveItem(row, id, $('c-file'), true, id ? findItem(id) : null);
      await loadItems();
      closeDialog();
    } catch (err) {
      message('Could not save: ' + friendly(err));
    } finally { btn.disabled = false; }
  });

  /* ---------- Login / Logout ---------- */
  $('view-login').addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true; message('Logging in...', true);
    try {
      const res = await sb.auth.signInWithPassword({ email: $('l-email').value.trim(), password: $('l-pass').value });
      if (res.error) { message('Incorrect email or password.'); return; }
      isAdmin = true;
      $('l-pass').value = '';
      render();
      closeDialog();
    } catch (err) {
      message('Could not log in: ' + friendly(err));
    } finally { btn.disabled = false; }
  });

  $('logout-btn').addEventListener('click', async function () {
    await sb.auth.signOut();
    isAdmin = false;
    render();
  });

  /* ----------  Button ---------- */
  $('admin-open').addEventListener('click', function () {
    if (!hasConfig) {
      $('setup-note').textContent = 'Follow the steps in ADMIN-SETUP.txt, and paste the URL and key into config.js.';
      showView('setup');
    } else if (!hasLibrary) {
      $('setup-note').textContent = 'Check your internet connection. Admin needs internet access.';
      showView('setup');
    } else {
      showView('login');
    }
  });
  $('dlg-close').addEventListener('click', closeDialog);
  $('add-project-btn').addEventListener('click', function () { openProjectForm(null); });
  $('add-cert-btn').addEventListener('click', function () { openCertForm(null); });

  // Edit / Delete (card ekak athule thiyena bottom)
  document.addEventListener('click', async function (e) {
    const b = e.target.closest('[data-act]');
    if (!b || !isAdmin) return;
    const it = findItem(b.dataset.id);
    if (!it) return;
    if (b.dataset.act === 'edit') {
      if (it.kind === 'project') openProjectForm(it); else openCertForm(it);
    } else if (b.dataset.act === 'delete') {
      if (!window.confirm('"' + it.title + '" Delete this?')) return;
      b.disabled = true;
      const res = await sb.from('items').delete().eq('id', it.id);
      if (res.error) { b.disabled = false; window.alert('Could not delete: ' + friendly(res.error)); return; }
      await removeFile(it.file_path);
      await loadItems();
    }
  });

  /* ---------- start ---------- */
  async function init() {
    render();
    if (!sb) return;
    sb.auth.onAuthStateChange(function (event, session) {
      isAdmin = !!session;
      render();
    });
    const s = await sb.auth.getSession();
    isAdmin = !!(s.data && s.data.session);
    await loadItems();
  }
  init();
})();
