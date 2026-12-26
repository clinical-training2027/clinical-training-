function getAllNavTabs(u) {
  const expired = isExpired(u);
  const base = CORE_TABS.filter(([k]) => !expired ? hasPerm(u, k) : (k === 'home' || k === 'ann'))
    .map(([k, ar, en, ic]) => ({ id: k, label: t(ar, en), icon: ic, custom: false }));
  const extras = (!expired ? (DB.customTabs || []).filter(ct => ct.visible !== false) : [])
    .map(ct => ({ id: ct.id, label: L() ? (ct.titleEn || ct.titleAr) : ct.titleAr, icon: ct.icon || 'folder', custom: true }));
  const list = [...base, ...extras];
  if (isOwner(u)) list.push({ id: 'admin', label: t('الإدارة والصلاحيات', 'Admin & Perms'), icon: 'admin', custom: false });
  return list;
}

function render() {
  document.documentElement.lang = DB.lang;
  document.documentElement.dir = L() ? 'ltr' : 'rtl';
  const u = me();
  if (!u) return renderLogin();
  const navTabs = getAllNavTabs(u);
  if (!navTabs.some(x => x.id === S.tab)) S.tab = navTabs[0]?.id || 'home';
  document.getElementById('app').innerHTML = `
    <header><div class="h-in">
      <div class="h-brand"><div class="h-ico">${ICON_LIBRARY.pulse}</div><div>
        <div class="h-title">${esc(L() ? DB.settings.orgEn : DB.settings.org)}</div>
        <div class="h-sub">${esc(L() ? (u.nameEn || u.name) : u.name)} · ${esc(u.roleTitle)}</div>
      </div></div>
      <div class="h-clock"><span class="pulse"></span><b id="hdr-clock">${nowSecStr()}</b></div>
      <div class="h-acts">
        <div class="lang"><button class="${!L() ? 'on' : ''}" onclick="DB.lang='ar';save();render()">ع</button><button class="${L() ? 'on' : ''}" onclick="DB.lang='en';save();render()">EN</button></div>
        <button class="h-btn" onclick="logout()">${t('خروج', 'Logout')}</button>
      </div>
    </div></header>
    <nav class="tabs">${navTabs.map(tb => `<button class="${S.tab === tb.id ? 'on' : ''}" onclick="S.tab='${tb.id}';render()">${iconSvg(tb.icon)}<span>${esc(tb.label)}</span></button>`).join('')}</nav>
    <main id="view"></main>`;
  const v = document.getElementById('view');
  if (isExpired(u)) {
    v.innerHTML = `<div class="warn">${t('انتهت فترة التدريب لهذا الحساب في', 'Training period expired on')} <b>${esc(u.endDate)}</b>.</div>`;
    const box = document.createElement('div'); v.appendChild(box);
    if (S.tab === 'ann') renderAnn(box, u); else renderHome(box, u);
    return;
  }
  const customTab = (DB.customTabs || []).find(ct => ct.id === S.tab);
  if (customTab) return renderCustomTab(v, u, customTab);
  const map = { home: renderHome, attendance: renderAttendance, alarms: renderAlarms, zoom: renderZoom, ann: renderAnn, chat: renderChat, tasks: renderTasks, eval: renderEval, media: renderMedia, admin: renderAdmin };
  (map[S.tab] || renderHome)(v, u);
}
function logout() { S.user = null; render(); }

function renderLogin() {
  const isOwnerMode = S.loginMode === 'owner';
  const heroBg = DB.media?.heroImage || 'hero.jpg';
  const showQuick = DB.settings.showQuickDemo !== false;
  document.getElementById('app').innerHTML = `
    <div class="login-wrap">
      <div class="lcard">
        <div class="brand-row"><span class="brand-badge"><span class="pulse"></span>${t('بوابة تدريب سريري جاهزة للنشر', 'Ready-to-Deploy Clinical Portal')}</span>
          <div class="lang"><button class="${!L() ? 'on' : ''}" onclick="DB.lang='ar';save();render()">ع</button><button class="${L() ? 'on' : ''}" onclick="DB.lang='en';save();render()">EN</button></div>
        </div>
        <div class="l-logo">${ICON_LIBRARY.pulse}</div>
        <h1>${esc(L() ? DB.settings.orgEn : DB.settings.org)}</h1>
        <p class="sub">${t('دخول سريع للطلاب بدون إيميل أو جوال · الإعدادات والصلاحيات للمالك فقط بالإيميل', 'Fast student entry · Owner-only email access')}</p>
        <div class="live-pill"><div><div class="dt">${L() ? dateEn() : dateAr()}</div><small>${t('التوقيت الحي', 'Live Time')}</small></div><span class="clock" id="login-clock">${nowSecStr()}</span></div>
        <div class="mode-tabs">
          <button class="mode-btn ${!isOwnerMode ? 'on' : ''}" onclick="S.loginMode='student';render()">🎓 ${t('دخول المتدرب (بالاسم فقط)', 'Trainee (Name Only)')}</button>
          <button class="mode-btn ${isOwnerMode ? 'on' : ''}" onclick="S.loginMode='owner';render()">🔐 ${t('دخول المالك (بالإيميل)', 'Owner (Email Only)')}</button>
        </div>
        <div id="lerr"></div>
        ${!isOwnerMode ? `
          <label class="lbl">${t('اسم المتدرب', 'Trainee Name')}<input id="st-name" placeholder="${t('مثال: سارة محمد', 'e.g. Sara Mohammed')}" onkeydown="if(event.key==='Enter')loginStudent()"></label>
          <button class="pri fw" onclick="loginStudent()">${t('دخول إلى البوابة', 'Enter Portal')}</button>
          ${showQuick ? `<div class="quick-box"><small>${t('تجربة سريعة للطلاب:', 'Quick student demo:')}</small><div class="quick-grid"><button class="qchip" onclick="quickStudent('st1')">🎓 ${t('طالب نشط', 'Active')}</button><button class="qchip bad" onclick="quickStudent('st2')">⛔ ${t('منتهي الفترة', 'Expired')}</button></div></div>` : ''}
        ` : `
          ${!DB.settings.ownerClaimed ? `
            <div class="note">${t('أول مرة فقط: ثبّت بريدك الإلكتروني ليصبح حساب المالك حصرياً لك.', 'First time: lock your owner email.')}</div>
            <label class="lbl">${t('بريدك الإلكتروني (المالك)', 'Owner Email')}<input id="own-email" type="email" placeholder="owner@example.com"></label>
            <button class="pri fw" onclick="claimOwner()">${t('تثبيت الإيميل والدخول كمالك', 'Lock Email & Enter')}</button>
          ` : `
            <label class="lbl">${t('البريد الإلكتروني المثبّت للمالك', 'Locked Owner Email')}<input id="own-email" type="email" placeholder="owner@example.com" onkeydown="if(event.key==='Enter')loginOwner()"></label>
            <button class="pri fw" onclick="loginOwner()">${t('دخول المالك', 'Owner Sign In')}</button>
          `}
        `}
      </div>
      <div class="hero" style="background:linear-gradient(145deg,rgba(11,60,73,.35),rgba(23,82,97,.38)),url('${esc(heroBg)}') center/cover no-repeat">
        <div class="ov">
          <h2>${t('إدارة سريرية دقيقة وسهلة', 'Accurate & Simple Clinical Management')}</h2>
          <p>${t('أضف أقساماً وتبويبات وأيقونات جديدة من داخل التطبيق مباشرة دون لمس الأكواد.', 'Add tabs & icons inside the app without code.')}</p>
          <div class="feat-grid">
            <div class="feat">${ICON_LIBRARY.zoom}<span>Zoom</span></div>
            <div class="feat">${ICON_LIBRARY.alarms}<span>${t('منبهات', 'Alarms')}</span></div>
            <div class="feat">${ICON_LIBRARY.admin}<span>${t('صلاحيات', 'Admin')}</span></div>
          </div>
        </div>
      </div>
    </div>`;
}
