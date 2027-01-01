(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const url = document.querySelector('[property="og:url"]').content;
  const sheet = $('sheet'), viewer = $('viewer'), body = $('sheet-body');
  const sides = [['groom', '신랑'], ['bride', '신부']];
  const preview = window !== window.parent && new URLSearchParams(location.search).has('preview');
  const pad = n => String(n).padStart(2, '0');
  const ONE_DAY = 86400000;
  let data, photos, current, eventDay, toastTimer, activeFamily;

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#' + name);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
  }
  function button(text, fn, cls = 'action') {
    const node = el('button', text, cls);
    node.type = 'button';
    node.onclick = fn;
    return node;
  }
  function openSheet(title, ...nodes) {
    activeFamily = null;
    $('sheet-title').textContent = title;
    body.replaceChildren(...nodes);
    sheet.querySelector('output').textContent = '';
    if (!sheet.open) sheet.showModal();
  }
  function notify(message) {
    clearTimeout(toastTimer);
    document.querySelectorAll('.notice').forEach(n => { n.textContent = ''; });
    const output = document.querySelector(sheet.open ? '#sheet output' : 'body > output');
    output.textContent = message;
    toastTimer = setTimeout(() => { output.textContent = ''; }, 2100);
  }
  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      notify(label + ' 복사 완료');
    } catch {
      const input = el('input');
      input.value = text;
      input.readOnly = true;
      openSheet(label + ' 복사', el('p', '선택된 내용을 길게 누르거나 Ctrl+C로 복사해 주세요.'), input);
      input.focus();
      input.select();
    }
  }

  function setDate() {
    const [year, month, day] = data.date.split('-').map(Number);
    eventDay = Date.UTC(year, month - 1, day);
    const weekday = new Date(eventDay).getUTCDay();
    const date = [year, pad(month), pad(day)];
    $('cover-date').textContent = date.join('. ');
    $('wedding-day').textContent = date.join('. ') + '. ' + ['SUN','MON','TUE','WED','THU','FRI','SAT'][weekday];
    $('cover-date').dateTime = $('wedding-day').dateTime = data.date;
    const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    $('month').replaceChildren();
    let row;
    for (let i = 0; i < Math.ceil((first + last) / 7) * 7; i++) {
      if (i % 7 === 0) row = $('month').insertRow();
      const d = i + 1 - first;
      const cell = row.insertCell();
      const value = new Date(Date.UTC(year, month - 1, d)).getUTCDate();
      cell.append(el('span', String(value)));
      if (d < 1 || d > last) {
        cell.className = 'other';
        cell.setAttribute('aria-hidden', 'true');
      }
      if (d === day) {
        cell.className = 'wedding';
        cell.setAttribute('aria-label', month + '월 ' + day + '일 예식일');
      }
    }
    countDays();
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cover = document.querySelector('.cover');
  function openEnvelope() {
    const finish = () => {
      cover.classList.remove('opening');
      cover.classList.add('opened');
    };
    if (preview || reducedMotion.matches || window.scrollY > 0) return finish();
    // Start as soon as the names and photo URL are set. Never wait for load.
    cover.classList.add('opening');
    const insert = cover.querySelector('.insert');
    insert.addEventListener('animationend', finish, {once:true});
    insert.addEventListener('animationcancel', finish, {once:true});
    setTimeout(finish, 1350);
  }

  let displayedDiff, observer, frame, started = false;
  function countDays() {
    // Count civil dates in Korea, even when guests open the invitation abroad.
    const today = Math.floor((Date.now() + 9 * 3600000) / ONE_DAY);
    const diff = eventDay / ONE_DAY - today;
    if (diff === displayedDiff) return;
    displayedDiff = diff;
    observer?.disconnect();
    cancelAnimationFrame(frame);
    const days = $('days');
    days.classList.toggle('today', diff === 0);
    const label = Math.abs(diff) === 1 ? 'Day' : 'Days';
    $('count-label').textContent = !diff ? 'Our Wedding Day' : label + (diff > 0 ? ' to go' : ' together');
    days.parentElement.setAttribute('aria-label', diff === 0 ? '결혼식 당일' :
      diff > 0 ? '결혼식까지 ' + diff + '일 남았습니다' : '함께한 지 ' + Math.abs(diff) + '일');
    days.textContent = diff ? Math.abs(diff) : 'D-Day';
    if (started || diff <= 0 || preview || reducedMotion.matches || !('IntersectionObserver' in window)) return;

    days.textContent = '0';
    observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .25)) return;
      observer.disconnect();
      started = true;
      // Use elapsed time so the animation is equally quick at any refresh rate.
      const duration = Math.min(1000, 280 + diff * 12);
      let start, current = 0;
      function step(now) {
        if (start === undefined) start = now;
        const t = reducedMotion.matches || document.hidden ? 1 : Math.min(1, (now - start) / duration);
        const value = Math.round(diff * t * (2 - t));
        if (value !== current) {
          current = value;
          days.textContent = value;
        }
        if (current < diff) frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }, {threshold:.25});
    observer.observe(days);
  }
  function calendarFile() {
    const utc = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const esc = t => t.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding invitation//KO',
      'BEGIN:VEVENT', 'UID:' + data.date + '-wedding@quokka-hunter.github.io', 'DTSTAMP:' + utc(Date.now())];
    // All-day events have an exclusive end date and no time zone.
    lines.push('DTSTART;VALUE=DATE:' + utc(eventDay).slice(0,8),
      'DTEND;VALUE=DATE:' + utc(eventDay + ONE_DAY).slice(0,8));
    const location = [data.venue, data.address].filter(Boolean).join(' ');
    if (location) lines.push('LOCATION:' + esc(location));
    lines.push('SUMMARY:' + esc(data.groom.name + ' · ' + data.bride.name + ' 결혼식'),
      'URL:' + url, 'END:VEVENT', 'END:VCALENDAR', '');
    // Fold long location lines without splitting a UTF-8 character.
    const encoder = new TextEncoder();
    const folded = lines.map(line => {
      let output = '', bytes = 0;
      for (const char of line) {
        const size = encoder.encode(char).length;
        if (bytes + size > 75) { output += '\r\n '; bytes = 1; }
        output += char;
        bytes += size;
      }
      return output;
    });
    const link = el('a');
    link.href = URL.createObjectURL(new Blob([folded.join('\r\n')], {type:'text/calendar;charset=utf-8'}));
    link.download = 'wedding.ics';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  function picture(img, photo, position = 'center') {
    if (!photo) return;
    // Manual ZIP exports can reuse a numbered file name for a different image.
    const version = /^photo-\d+\.jpg$/i.test(photo.file) && data.share?.version;
    const src = photo.preview || 'photos/' + encodeURIComponent(photo.file) +
      (version ? '?v=' + encodeURIComponent(version) : '');
    if (img.getAttribute('src') !== src) img.src = src;
    img.alt = photo.alt || '웨딩 사진';
    const crop = data[img.id+'Crop'];
    if (crop) window.weddingCard.place(img,crop);
    else img.style.objectPosition = img.id === 'ending' ? (photo.position || 'center') : position;
  }

  const firstBatch = 9;
  const grid = $('photo-grid'), more = $('more-photos');
  let expanded = false;

  // Give an in-app browser one Back step for the entire viewing session.
  // The editor iframe must never create entries in its parent's history.
  const galleryHistory = !preview && window.history?.pushState && window.history;
  const inViewerEntry = () => Number.isInteger(galleryHistory?.state?.weddingPhoto);

  function openPhoto(index) {
    if (galleryHistory && !inViewerEntry()) {
      try {
        galleryHistory.pushState({weddingPhoto:index}, '', '#photo-view');
      } catch { /* Restricted webviews can still use the close button. */ }
    }
    slideTo(index);
    viewer.showModal();
  }

  function syncViewer() {
    if (!inViewerEntry() || !photos.length) {
      if (viewer.open) viewer.close();
      return;
    }
    // Forward or reload can restore the viewer without another thumbnail click.
    const index = Math.min(galleryHistory.state.weddingPhoto, photos.length - 1);
    if (index >= firstBatch && !expanded) {
      expanded = true;
      renderGallery();
    }
    if (!viewer.open) openPhoto(index);
  }

  function renderGallery() {
    if (photos.length <= firstBatch) expanded = false;
    const count = expanded ? photos.length : Math.min(firstBatch, photos.length);
    more.hidden = count === photos.length;
    // Keep existing buttons and images in place while expanding or editing the card.
    while (grid.childElementCount > count) grid.lastElementChild.remove();
    for (let i = 0; i < count; i++) {
      let thumb = grid.children[i];
      if (!thumb) {
        thumb = button('', () => openPhoto(i), 'picture');
        thumb.setAttribute('aria-haspopup', 'dialog');
        const img = el('img');
        img.loading = 'lazy';
        img.draggable = false;
        thumb.append(img);
        grid.append(thumb);
      }
      picture(thumb.firstChild, photos[i], photos[i].thumbPosition || '50% 25%');
      thumb.setAttribute('aria-label', (i + 1) + '번 사진 크게 보기' + (photos[i].alt ? ', ' + photos[i].alt : ''));
    }
    if (viewer.open) {
      if (count) slideTo(Math.min(current, photos.length - 1));
      else viewer.close();
    }
  }

  function slideTo(index) {
    current = (index + photos.length) % photos.length;
    const image = $('large');
    picture(image, photos[current]);
    $('prev-photo').hidden = $('next-photo').hidden = photos.length === 1;
    $('photo-count').textContent = (current + 1) + ' / ' + photos.length;
    if (inViewerEntry() && galleryHistory.state.weddingPhoto !== current) {
      try {
        galleryHistory.replaceState({weddingPhoto:current}, '');
      } catch { /* A history rate limit must not interrupt swiping. */ }
    }
    if (image.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      image.animate([{opacity:.55},{opacity:1}], {duration:250});
    }
  }

  function initGallery() {
    more.onclick = () => {
      expanded = true;
      renderGallery();
      grid.children[firstBatch].focus({preventScroll:true});
    };
    $('prev-photo').onclick = () => slideTo(current - 1);
    $('next-photo').onclick = () => slideTo(current + 1);
    const image = $('large');
    let start;
    // Keep normal page zoom and image menus outside the photo viewer.
    function cancelGesture(event) {
      start = null;
      if (event.cancelable) event.preventDefault();
    }
    image.addEventListener('contextmenu', cancelGesture);
    // Fallback for webviews that handle pinch gestures separately from touch-action.
    viewer.addEventListener('gesturestart', cancelGesture, {passive:false});
    viewer.addEventListener('touchstart', event => {
      if (event.touches.length > 1) cancelGesture(event);
    }, {passive:false});
    image.addEventListener('pointerdown', e => {
      if (!e.isPrimary) { start = null; return; }
      start = {x:e.clientX, y:e.clientY};
      image.setPointerCapture(e.pointerId);
    });
    image.addEventListener('pointercancel', () => { start = null; });
    image.addEventListener('pointerup', e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        slideTo(current + (dx > 0 ? -1 : 1));
      }
    });
    viewer.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        slideTo(current + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
  }

  function contacts(person, role) {
    return [[role, person.name, person.phone], ['아버지', person.father, person.fatherPhone],
      ['어머니', person.mother, person.motherPhone]].filter(([, , phone]) => phone?.trim());
  }
  function contactRow([role, name, phone]) {
    const row = el('div', '', 'record');
    const info = el('div', [role,name].filter(Boolean).join(' '));
    info.append(el('small', phone));
    row.append(info);
    const digits = phone.replace(/[^\d+]/g, '');
    if (!/^\+?\d{7,15}$/.test(digits) || digits === '01000000000') {
      row.append(el('small', digits === '01000000000' ? '예시 번호' : '번호 확인 필요'));
    } else {
      for (const [protocol, label, symbol] of [['tel','전화','call'],['sms','문자','chat']]) {
        const a = el('a', label, 'action');
        a.prepend(icon(symbol));
        a.setAttribute('aria-label', role + ' ' + name + ' ' + label);
        a.href = protocol + ':' + digits;
        row.append(a);
      }
    }
    return row;
  }
  function accountRow(account, person, role) {
    const {relation, holder} = window.weddingAccount(person, role, account);
    const owner = [relation, holder].filter(Boolean).join(' ');
    const row = el('div', '', 'record account');
    const detail = el('div');
    const bank = el('small');
    if (account.bank) bank.append(account.bank + ' ');
    bank.append(el('span', account.number, 'number'));
    detail.append(el('div', owner, 'owner'), bank);
    const copyNumber = button('복사', () => copy(account.number.replace(/[-\s]/g, ''), '계좌번호'));
    copyNumber.setAttribute('aria-label', owner + ' 계좌번호 복사');
    row.append(detail, copyNumber);
    return row;
  }
  function showFamily(key, role, group) {
    const person = data[key];
    const isContact = group === 'contact';
    const accounts = person.accounts.filter(a => a.number.trim());
    const rows = isContact ? contacts(person,role).map(contactRow) :
      accounts.map(a => accountRow(a,person,role));
    if (!rows.length) { sheet.close(); return; }
    const title = role + ' ' + person.name + ' 측' + (isContact ? ' 연락처' : ' 계좌');
    openSheet(title, ...rows);
    activeFamily = {key, role, group};
    if (!isContact && accounts.some(a => /^0+$/.test(a.number.replace(/\D/g, '')))) {
      body.append(el('p', '0으로만 된 번호는 예시 계좌입니다.'));
    }
  }
  function renderFamilies() {
    $('family').replaceChildren();
    for (const [key, role] of sides) {
      const person = data[key];
      const family = el('div');
      const parents = [person.father, person.mother].filter(Boolean).join(' · ');
      if (parents) {
        family.className = 'family-row';
        family.append(el('span', parents), el('small', '의'), el('small', person.relation));
      } else {
        family.className = 'couple-only';
        family.append(el('small', role));
      }
      const name = parents ? person.givenName?.trim() || window.weddingGivenName(person.name) : person.name;
      family.append(el('strong', name));
      $('family').append(family);
    }
    for (const group of ['contact','gift']) {
      const contact = group === 'contact';
      const list = $(group).querySelector('.sides');
      list.replaceChildren();
      for (const [key, role] of sides) {
        const person = data[key];
        const records = contact ? contacts(person, role) : person.accounts.filter(a => a.number.trim());
        if (!records.length) continue;
        const title = role + ' ' + person.name + ' 측';
        const item = el('div');
        const label = contact ? '연락처 보기' : '마음 전하실 곳';
        const show = button(label, () => showFamily(key, role, group));
        show.setAttribute('aria-label', title + ' ' + label);
        item.append(el('span', title), show);
        list.append(item);
      }
      $(group).hidden = !list.childElementCount;
    }
    if (sheet.open && activeFamily) {
      showFamily(activeFamily.key, activeFamily.role, activeFamily.group);
    }
  }
  function render(config) {
    data = config;
    photos = data.photos.filter(p => p.file);
    document.title = data.groom.name + ' · ' + data.bride.name + ' | ' + data.title;
    for (const [key] of sides) $(key + '-en').textContent = data[key].english || data[key].name;
    $('greeting').textContent = data.title;
    $('message').textContent = data.message;
    $('thanks').textContent = data.closing;
    $('hall').textContent = data.venue;
    $('address').textContent = data.address;
    $('directions').textContent = data.directions;
    $('copy-place').hidden = !data.address;
    const link = /^https:\/\//i.test(data.mapUrl) ? data.mapUrl :
      data.address ? 'https://map.naver.com/p/search/' + encodeURIComponent(data.address) : '';
    $('map').hidden = !link;
    $('map').href = link;
    $('venue').hidden = !(data.venue || data.address || data.directions || link);
    $('gallery').hidden = !photos.length;
    for (const kind of ['cover','ending']) {
      const file = data[kind];
      const img = $(kind);
      (kind === 'cover' ? img.parentElement : img).hidden = !file;
      if (file) {
        const legacy = photos.find(p => p.file === file);
        picture(img,{file, alt:legacy?.alt, position:legacy?.position, preview:preview && data.previewURLs?.[kind]});
      }
    }
    renderGallery();
    renderFamilies();
    setDate();
  }

  $('save-date').onclick = calendarFile;
  $('copy-place').onclick = () => copy(data.address, '주소');
  const shareUrl = () => window.weddingCard.link(data,url);
  $('copy-url').onclick = () => copy(shareUrl(), '청첩장 주소');
  $('show-qr').onclick = () => {
    const image = el('img');
    image.src = 'assets/invitation-qr.png?v=2';
    image.alt = '청첩장 주소 QR 코드';
    const download = el('a', 'QR 코드 저장', 'action');
    download.href = image.src;
    download.download = 'invitation-qr.png';
    openSheet('청첩장 QR 코드', image, el('p', '카메라로 스캔하면 청첩장이 열립니다.'), download);
  };
  $('share-kakao').onclick = () => window.shareWeddingOnKakao(data, shareUrl(), () => {
    openSheet('카카오톡으로 공유하기', el('p', '청첩장 주소를 복사해 카카오톡 대화방에 붙여 넣어 주세요.'),
      button('청첩장 주소 복사', () => copy(shareUrl(), '청첩장 주소')));
  });
  for (const dialog of [sheet, viewer]) {
    dialog.querySelector('.dismiss').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
  }
  initGallery();
  render(window.WEDDING);
  if (galleryHistory) {
    window.addEventListener('popstate', syncViewer);
    viewer.addEventListener('close', () => {
      // X, Escape and native Android dialog dismissal also remove our entry.
      // A popstate-driven close has already left it, so never go back twice.
      if (!viewer.open && inViewerEntry()) galleryHistory.back();
    });
    syncViewer();
  }
  openEnvelope();
  if (!preview) window.watchInvitation?.(render);
  setInterval(countDays, 60000);
  document.addEventListener('visibilitychange', countDays);
  if (preview) {
    window.addEventListener('message', e => {
      if (e.origin !== location.origin || e.source !== window.parent) return;
      if (e.data?.type === 'photo-crop' && ['cover','ending'].includes(e.data.kind)) {
        const kind = e.data.kind;
        data[kind+'Crop'] = e.data.value;
        window.weddingCard.place($(kind),e.data.value);
      } else if (e.data?.type === 'invitation-preview') {
        const index = e.data.photoIndex;
        const inspect = e.data.scrollTo === 'gallery' && Number.isInteger(index) && index >= 0 && index < e.data.value.photos.length;
        if (inspect && index >= firstBatch) expanded = true;
        render(e.data.value);
        if (inspect && viewer.open) slideTo(index);
        const dest = inspect ? grid.children[index] : $(e.data.scrollTo);
        if (inspect && !viewer.open) dest?.focus({preventScroll:true});
        if (dest && !sheet.open && !viewer.open) dest.scrollIntoView({behavior:'instant',block:'center'});
      }
    });
  } else if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const appear = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('arrive');
          appear.unobserve(entry.target);
        }
      }
    }, {threshold:.06});
    document.querySelectorAll('.appear').forEach(node => appear.observe(node));
  }
})();
