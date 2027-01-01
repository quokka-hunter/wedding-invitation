(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const form = $('form'), preview = $('preview');
  const publisher = window.weddingPublisher;
  let published = window.WEDDING;
  const draft = JSON.parse(JSON.stringify(window.WEDDING));
  delete draft.time; // Do not re-export the optional time in older invitations.
  const sides = [['groom','신랑'], ['bride','신부']];
  const blobs = new Map();
  const photoLimit = 30;
  let replace = null, sequence = 0, dirty = false, busy = false;
  let activeTarget = 'cover', statusTimer;
  const samples = ['garden.jpg','flowers.jpg','cover.jpg','dance.jpg'];
  const pathFor = photo => photo.preview || 'photos/' + encodeURIComponent(photo.file);

  function node(tag, text, cls) {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function action(label, fn, cls) {
    const btn = node('button', label, cls);
    btn.type = 'button';
    btn.onclick = fn;
    return btn;
  }
  function field(label, parent, prop, type = 'text', required = false) {
    const wrap = node('label', label);
    const input = node('input');
    input.type = type;
    input.dataset.prop = prop;
    input.required = required;
    input.value = parent[prop] || '';
    input.oninput = () => { parent[prop] = input.value.trim(); };
    wrap.append(input);
    return wrap;
  }
  function status(message, persistent = false) {
    clearTimeout(statusTimer);
    $('status').textContent = message;
    if (!persistent) statusTimer = setTimeout(() => { $('status').textContent = ''; }, 4500);
  }
  function update(jump = '', photoIndex) {
    if (publisher.containsToken(draft)) return;
    if (jump) activeTarget = jump;
    const value = {...draft, previewURLs:frames.previewURLs(), date:draft.date || window.WEDDING.date};
    preview.contentWindow.postMessage({type:'invitation-preview', value, scrollTo:jump, photoIndex},
      location.protocol === 'file:' ? '*' : location.origin);
  }
  function markDirty() {
    dirty = true;
    $('save').disabled = busy || !publisher.canPublish;
    if ($('activity').dataset.state === 'success') $('activity').hidden = true;
  }
  function cropChanged(kind) {
    markDirty();
    if (kind === 'cover' || kind === 'ending') {
      activeTarget = kind;
      preview.contentWindow.postMessage({type:'photo-crop', kind, value:draft[kind+'Crop']},
        location.protocol === 'file:' ? '*' : location.origin);
    }
  }
  function changed(jump, photoIndex) {
    markDirty();
    frames.renderText();
    update(jump, photoIndex);
  }
  function renderPeople() {
    for (const id of ['couple','parents','phones']) $(id).replaceChildren();
    for (const [side,title] of sides) {
      const person = draft[side];
      const group = (id, ...fields) => {
        const col = node('div','','grid');
        col.append(node('h3', title), ...fields);
        $(id).append(col);
      };
      const name = field('이름', person, 'name', 'text', true);
      const given = field('혼주 소개용 이름', person, 'givenName');
      const suggest = () => { given.querySelector('input').placeholder = window.weddingGivenName(person.name); };
      name.querySelector('input').addEventListener('input', suggest);
      suggest();
      group('couple', name, field('영문 표기', person, 'english'));
      group('parents', field('아버지',person,'father'), field('어머니',person,'mother'),
        field('관계',person,'relation'), given);
      group('phones', field('본인',person,'phone','tel'), field('아버지',person,'fatherPhone','tel'),
        field('어머니',person,'motherPhone','tel'));
    }
  }
  function accountFields(person, title, account) {
    const head = node('div','','split');
    const relation = node('label','관계');
    const select = node('select');
    const custom = node('input');
    custom.placeholder = '관계 직접 입력';
    custom.setAttribute('aria-label','관계 직접 입력');
    const roles = ['아버지','어머니',title];
    for (const role of roles) select.add(new Option(role,role));
    select.add(new Option('직접 입력',''));
    const owner = window.weddingAccount(person, title, account);
    account.relation = owner.relation;
    select.value = roles.includes(owner.relation) ? owner.relation : '';
    custom.hidden = !!select.value;
    custom.value = select.value ? '' : owner.relation;
    const name = field('성함 (예금주)', account, 'holder');
    const input = name.querySelector('input');
    const linkedName = () => window.weddingAccount(person, title, account).familyName;
    const syncName = () => {
      input.value = account.holder || linkedName();
      input.placeholder = linkedName() || '성함 입력';
    };
    input.oninput = () => {
      const value = input.value.trim();
      account.holder = value === linkedName() ? '' : value;
    };
    input.onblur = syncName;
    select.oninput = () => {
      custom.hidden = !!select.value;
      account.relation = select.value || custom.value.trim();
      syncName();
    };
    custom.oninput = () => { account.relation = custom.value.trim(); syncName(); };
    syncName();
    relation.append(select, custom);
    head.append(relation, name);
    return head;
  }
  function renderAccounts() {
    $('accounts').replaceChildren();
    for (const [side,title] of sides) {
      const list = draft[side].accounts;
      const group = node('div','','account-side');
      group.append(node('h3', title + ' 측'));
      list.forEach((account, index) => {
        const row = node('div','','account');
        const bank = node('div','','split bank');
        bank.append(field('은행',account,'bank'), field('계좌번호',account,'number','tel'));
        row.append(accountFields(draft[side],title,account), bank, action('계좌 삭제', () => {
          list.splice(index, 1);
          renderAccounts();
          changed('gift');
        }));
        group.append(row);
      });
      group.append(action('+ ' + title + ' 측 계좌 추가', () => {
        const relation = ['아버지','어머니',title].find(r => !list.some(a => a.relation === r)) || title;
        list.push({relation,holder:'',bank:'',number:''});
        renderAccounts();
        changed('gift');
        const columns = $('accounts').querySelectorAll('.account-side');
        const rows = columns[side === 'groom' ? 0 : 1].querySelectorAll('.account');
        rows[rows.length - 1].querySelector('select').focus();
      }));
      $('accounts').append(group);
    }
  }
  $('clear-phones').onclick = () => {
    for (const [key] of sides) {
      for (const attr of ['phone','fatherPhone','motherPhone']) {
        if (draft[key][attr] === '010-0000-0000') draft[key][attr] = '';
      }
    }
    renderPeople();
    changed('contact');
  };
  $('clear-accounts').onclick = () => {
    for (const [key] of sides) draft[key].accounts = draft[key].accounts.filter(a => a.number !== '000-0000-0000');
    renderAccounts();
    changed('gift');
  };

  function release(photo) {
    if (photo.preview) URL.revokeObjectURL(photo.preview);
    blobs.delete(photo.file);
  }
  function remove(photo) {
    const photos = draft.photos;
    photos.splice(photos.indexOf(photo), 1);
    release(photo);
  }
  function selectPhotos(photo) {
    replace = photo;
    $('choose').multiple = !photo;
    $('choose').value = '';
    $('choose').click();
  }
  function hasSamples() {
    return !blobs.size && draft.photos.length === samples.length &&
      samples.every(file => draft.photos.some(p => p.file === file));
  }
  const gallery = $('photos');
  const photoDialog = $('photo-editor');
  let editing;

  function movePhoto(from, to) {
    const photos = draft.photos;
    if (busy || !photos[from] || !photos[to] || from === to) return;
    photos.splice(to, 0, photos.splice(from, 1)[0]);
    renderPhotos();
    changed('gallery', to);
    gallery.querySelectorAll('.photo')[to].focus({preventScroll:true});
    $('order-note').textContent = (from + 1) + '번 사진을 ' + (to + 1) + '번째로 옮겼습니다.';
  }

  function editPhoto(photo) {
    const index = draft.photos.indexOf(photo);
    if (busy || index < 0) return;
    editing = photo;
    $('photo-title').textContent = (index + 1) + '번 사진 편집';
    $('photo-original').src = pathFor(photo);
    $('photo-alt').value = photo.alt || '';
    const order = $('photo-order');
    order.replaceChildren();
    draft.photos.forEach((_, i) => order.add(new Option((i + 1) + '번째', i)));
    order.value = String(index);
    update('gallery', index);
    photoDialog.showModal();
  }

  $('photo-cancel').onclick = () => photoDialog.close();
  $('photo-replace').onclick = () => {
    photoDialog.close();
    selectPhotos(editing);
  };
  $('photo-delete').onclick = () => {
    photoDialog.close();
    remove(editing);
    renderPhotos();
    changed('gallery');
  };
  $('photo-apply').onclick = () => {
    const from = draft.photos.indexOf(editing), to = Number($('photo-order').value);
    const description = $('photo-alt').value.trim();
    photoDialog.close();
    const edited = description !== (editing.alt || '');
    if (edited) editing.alt = description;
    if (from !== to) movePhoto(from, to);
    else if (edited) {
      renderPhotos();
      changed('gallery', from);
      gallery.querySelectorAll('.photo')[from].focus({preventScroll:true});
    }
  };

  function renderPhotos() {
    $('sample-warning').hidden = !hasSamples();
    const photos = draft.photos;
    gallery.replaceChildren();
    $('photo-count').textContent = '· ' + photos.length + '장';
    photos.forEach((photo,i) => {
      if (i === 9) gallery.append(node('div','더 보기 이후','photo-divider'));
      const card = action('', () => editPhoto(photo), 'photo');
      card.dataset.index = i;
      card.setAttribute('aria-label', (i + 1) + '번 사진 편집' + (photo.alt ? ', ' + photo.alt : ''));
      card.setAttribute('aria-haspopup', 'dialog');
      const thumb = node('img');
      thumb.src = pathFor(photo);
      thumb.alt = '';
      thumb.draggable = false;
      thumb.style.objectPosition = photo.thumbPosition || '50% 25%';
      card.append(thumb, node('span', String(i + 1), 'photo-number'));
      gallery.append(card);
    });
  }

  // Use the same drop positions for mouse, pen and touch. Delay touch drags
  // so an ordinary swipe can still scroll through a long gallery.
  function enablePhotoSorting() {
    let drag, frame, hold, suppressClick = false;
    const distance = (x,y) => Math.hypot(x - drag.x, y - drag.y);
    function prepare(target, x, y, pointer) {
      const card = target.closest('.photo');
      if (!card || busy || draft.photos.length < 2) return;
      const from = Number(card.dataset.index);
      drag = {card, from, to:from, x, y, pointer, active:false};
    }
    function lift() {
      if (!drag || busy) return;
      const d = drag;
      d.active = true;
      d.width = gallery.clientWidth;
      const grid = gallery.getBoundingClientRect();
      d.items = Array.from(gallery.querySelectorAll('.photo'));
      // Cache slots before shifting any neighbours, including the row break after photo 9.
      d.slots = d.items.map(item => {
        const r = item.getBoundingClientRect();
        return {x:r.left - grid.left, y:r.top - grid.top, size:r.width};
      });
      d.startTop = grid.top;
      d.startLeft = grid.left;
      d.header = document.querySelector('header').getBoundingClientRect().bottom;
      d.marker = node('div','','drop-slot');
      d.marker.setAttribute('aria-hidden','true');
      d.marker.style.width = d.slots[d.from].size + 'px';
      gallery.append(d.marker);
      gallery.classList.add('sorting');
      d.card.classList.add('lifted');
      place(d.x,d.y);
    }
    function place(x,y) {
      const d = drag, grid = gallery.getBoundingClientRect();
      d.px = x;
      d.py = y;
      const tx = x - grid.left, ty = y - grid.top;
      const shift = (el,dx,dy) => { el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
      shift(d.card, tx - d.x + d.startLeft, ty - d.y + d.startTop);
      let target = -1, nearest = Infinity;
      if (tx >= -8 && tx <= grid.width + 8 && ty >= -8 && ty <= grid.height + 8) {
        d.slots.forEach((slot, i) => {
          const dist = Math.hypot(tx - slot.x - slot.size/2, ty - slot.y - slot.size/2);
          if (dist < nearest) { nearest = dist; target = i; }
        });
      }
      if (target === d.target) return;
      d.target = target;
      d.to = target < 0 ? d.from : target;
      const dest = d.slots[d.to];
      shift(d.marker, dest.x, dest.y);
      d.card.lastElementChild.textContent = d.to + 1;
      d.items.forEach((item,i) => {
        if (i === d.from) return;
        const j = i > d.from && i <= d.to ? i - 1 : i < d.from && i >= d.to ? i + 1 : i;
        shift(item, d.slots[j].x - d.slots[i].x, d.slots[j].y - d.slots[i].y);
        item.lastElementChild.textContent = j + 1;
      });
    }
    function scroll() {
      const d = drag;
      const dy = Math.max(-16, Math.min(16, Math.min(0,d.py - d.header - 55)/4 +
        Math.max(0,d.py - window.innerHeight + 60)/4));
      if (Math.abs(dy) < 1) return;
      const rect = gallery.getBoundingClientRect();
      if ((dy < 0 && rect.top >= d.header) || (dy > 0 && rect.bottom <= window.innerHeight)) return;
      const top = window.scrollY;
      window.scrollBy(0,dy);
      if (top === window.scrollY) return;
      place(d.px,d.py);
      frame = requestAnimationFrame(scroll);
    }
    function follow(x,y) {
      place(x,y);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scroll);
    }
    function finish(drop) {
      const d = drag;
      if (!d) return;
      drag = null;
      clearTimeout(hold);
      if (!d.active) return;
      cancelAnimationFrame(frame);
      d.marker.remove();
      gallery.classList.remove('sorting');
      d.card.classList.remove('lifted');
      d.items.forEach((item,i) => {
        item.style.transform = '';
        item.lastElementChild.textContent = i + 1;
      });
      suppressClick = true;
      if (drop) movePhoto(d.from,d.to);
    }
    const cancel = () => finish(false);
    gallery.addEventListener('click', e => {
      if (suppressClick && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },true);
    gallery.addEventListener('contextmenu', e => {
      if (e.target.closest('.photo')) e.preventDefault();
    });
    gallery.addEventListener('pointerdown', e => {
      suppressClick = false;
      if (e.pointerType === 'touch' || e.button !== 0 || drag) return;
      prepare(e.target,e.clientX,e.clientY,e.pointerId);
      if (drag) drag.card.setPointerCapture(e.pointerId);
    });
    gallery.addEventListener('pointermove', e => {
      if (!drag || drag.pointer !== e.pointerId) return;
      if (!drag.active && distance(e.clientX,e.clientY) >= 5) lift();
      if (drag.active) follow(e.clientX,e.clientY);
    });
    gallery.addEventListener('pointerup', e => {
      if (drag && drag.pointer === e.pointerId) finish(true);
    });
    for (const event of ['pointercancel','lostpointercapture']) {
      gallery.addEventListener(event, e => { if (drag?.pointer === e.pointerId) cancel(); });
    }
    gallery.addEventListener('touchstart', e => {
      suppressClick = false;
      if (e.touches.length !== 1 || drag) return cancel();
      const t = e.touches[0];
      prepare(e.target,t.clientX,t.clientY,null);
      if (drag) hold = setTimeout(lift,300);
    },{passive:true});
    gallery.addEventListener('touchmove', e => {
      if (!drag || drag.pointer !== null) return;
      if (e.touches.length !== 1 || !e.cancelable) return cancel();
      const t = e.touches[0];
      if (!drag.active) {
        if (distance(t.clientX,t.clientY) > 7) cancel();
        return;
      }
      e.preventDefault();
      follow(t.clientX,t.clientY);
    },{passive:false});
    gallery.addEventListener('touchend', e => {
      if (drag?.pointer !== null) return;
      if (drag.active && e.cancelable) e.preventDefault();
      finish(true);
    },{passive:false});
    gallery.addEventListener('touchcancel', cancel);
    window.addEventListener('blur', cancel);
    window.addEventListener('resize', () => {
      if (drag?.active && drag.width !== gallery.clientWidth) cancel();
    });
    window.addEventListener('keydown', e => { if (e.key === 'Escape') cancel(); });
  }
  enablePhotoSorting();

  async function photoJpeg(source) {
    // Re-encode pixels in the browser, omitting EXIF data and keeping the original file untouched.
    const image = new Image();
    const objectUrl = typeof source === 'string' ? null : URL.createObjectURL(source);
    try {
      image.src = objectUrl || source;
      await image.decode();
      const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
      canvas.width = canvas.height = 1;
      if (!blob) throw Error('사진을 변환하지 못했습니다.');
      return blob;
    } finally { if (objectUrl) URL.revokeObjectURL(objectUrl); }
  }
  function setBusy(value) {
    busy = value;
    form.inert = value;
    $('save').disabled = value || !publisher.canPublish || !dirty;
    $('connect').disabled = value || !publisher.canPublish;
    $('backup').disabled = value;
  }
  async function addPhotos(files, previous) {
    if (busy || !files.length) return;
    const photos = draft.photos;
    const isSample = !previous && hasSamples();
    if (files.length + (isSample ? 0 : photos.length) - (previous ? 1 : 0) > photoLimit) {
      status('사진은 최대 ' + photoLimit + '장까지 넣을 수 있습니다.');
      return;
    }
    setBusy(true);
    const additions = [];
    try {
      for (const file of files) {
        $('photo-status').textContent = '사진 준비 중… ' + (additions.length+1) + ' / ' + files.length;
        if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw Error('JPG, PNG, WebP 사진을 선택하세요.');
        const blob = await photoJpeg(file);
        let key;
        do { key = 'new-' + (++sequence) + '.jpg'; }
        while (draft.photos.some(p => p.file === key));
        blobs.set(key, blob);
        additions.push({file:key, alt:'', preview:URL.createObjectURL(blob)});
      }
    } catch (error) {
      additions.forEach(release);
      $('photo-status').textContent = '사진을 불러오지 못했습니다. JPG, PNG, WebP 파일을 확인해 주세요.';
      return;
    } finally {
      setBusy(false);
    }
    if (previous) {
      const next = additions[0];
      photos.splice(photos.indexOf(previous),1,next);
      release(previous);
    } else {
      if (isSample) photos.splice(0).forEach(release);
      photos.push(...additions);
    }
    $('photo-status').textContent = isSample ? '예시 사진을 모두 새 사진으로 바꿨습니다.' : '';
    renderPhotos();
    changed('gallery', photos.indexOf(additions[0]));
  }

  const add = $('add-photo');
  add.onclick = () => selectPhotos(null);
  $('choose').onchange = event => addPhotos([...event.target.files], replace);
  add.ondragover = event => { event.preventDefault(); add.classList.add('over'); };
  add.ondragleave = () => add.classList.remove('over');
  add.ondrop = event => {
    event.preventDefault();
    add.classList.remove('over');
    addPhotos([...event.dataTransfer.files], null);
  };

  function offerDownload(blob, name) {
    const a = node('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  async function exportChanges() {
    const files = [];
    const data = JSON.parse(JSON.stringify(draft));
    const media = frames.output();
    data.share.version = Date.now().toString(36);
    async function addPhoto(file, name, blob) {
      const url = pathFor({file});
      if (!blob && /\.jpe?g$/i.test(file) && location.protocol !== 'file:') {
        const response = await fetch(url, {cache:'no-store'});
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw Error('Photo unavailable');
        blob = await response.blob();
      }
      files.push(['photos/' + name, blob || await photoJpeg(url)]);
      return name;
    }
    for (const [i,photo] of data.photos.entries()) {
      const name = 'photo-' + String(i+1).padStart(2,'0') + '.jpg';
      photo.file = await addPhoto(photo.file,name,blobs.get(photo.file));
      delete photo.preview;
    }
    for (const kind of ['cover','ending','share']) {
      const owner = kind === 'share' ? data.share : data;
      const key = kind === 'share' ? 'custom' : kind;
      const name = kind + '-source-' + data.share.version + '.jpg';
      owner[key] = await addPhoto(owner[key],name,media.uploads.get(kind));
    }
    data.share.image = 'share-' + data.share.version + '.jpg';
    files.push(['photos/' + data.share.image,await media.thumbnail()]);
    if (location.protocol !== 'file:') {
      const html = await fetch('index.html?backup=' + data.share.version,{cache:'no-store'});
      if (!html.ok) throw Error('Page unavailable');
      const page = window.cardOutput.index(await html.text(),data,publisher.site);
      files.push(['index.html',new Blob([page],{type:'text/html;charset=utf-8'})]);
    }
    const source = publisher.configSource(data);
    const settings = new Blob([source], {type:'text/javascript;charset=utf-8'});
    const zip = await window.makeWeddingZip([['invitation.js',settings], ...files]);
    offerDownload(zip,'wedding-update.zip');
    $('result').textContent = 'wedding-update.zip을 풀고 안에 있는 파일과 photos 폴더를 함께 올려 주세요. ZIP 파일 자체는 올리지 마세요.';
    $('done').showModal();
  }

  // Never publish implicitly when someone presses Enter in a text field.
  form.onsubmit = event => event.preventDefault();
  function validDraft() {
    if (busy || !form.reportValidity()) return false;
    if (!draft.cover || !draft.share.custom || !draft.ending) {
      status('표지, 카카오톡 공유, 마지막 사진을 모두 올려 주세요.');
      return false;
    }
    if (!draft.groom.name || !draft.bride.name || !draft.title || !draft.message) {
      status('이름과 초대 글을 확인해 주세요.');
      return false;
    }
    if (publisher.containsToken(draft)) {
      status('공개할 내용에 GitHub 토큰이 있습니다. 토큰은 GitHub 연결 창에만 입력해 주세요.');
      return false;
    }
    if (draft.kakaoJsKey && !/^[a-zA-Z0-9]{32}$/.test(draft.kakaoJsKey)) {
      status('카카오 JavaScript 키를 확인하세요. 사용하지 않으면 비워 두세요.');
      return false;
    }
    return true;
  }
  $('backup').onclick = async () => {
    if (!validDraft()) return;
    setBusy(true);
    status('변경 파일을 준비하고 있습니다.',true);
    try { await exportChanges(); status(''); }
    catch { status('파일을 준비하지 못했습니다. 사진이 모두 보이는지 확인한 뒤 배포된 편집기에서 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  };
  $('dismiss').onclick = () => $('done').close();
  $('go').href = $('upload').href;
  for (const field of form.querySelectorAll('[name]')) {
    field.value = draft[field.name] || '';
    field.oninput = () => { draft[field.name] = field.value.trim(); };
  }
  form.addEventListener('input', e => {
    if (e.target.type === 'file') return;
    const name = e.target.name;
    if (['name','father','mother'].includes(e.target.dataset.prop)) renderAccounts();
    const jump = e.target.dataset.prop === 'name' ? 'letter' : name === 'closing' ? 'ending' : name === 'date' ? 'month' :
      e.target.closest('details')?.dataset.jump;
    const card = e.target.closest('.photo');
    changed(jump, card ? Number(card.dataset.index) : undefined);
  });
  form.addEventListener('invalid', e => {
    document.body.classList.remove('viewing');
    $('switch').textContent = '미리보기';
    e.target.closest('details').open = true;
  }, true);
  for (const d of form.querySelectorAll('details')) {
    d.addEventListener('toggle', () => { if (d.open) update(d.dataset.jump); });
  }
  $('screen-size').onchange = () => {
    document.documentElement.style.setProperty('--preview-width', $('screen-size').value + 'px');
    update(activeTarget);
  };
  $('switch').onclick = () => {
    const viewing = document.body.classList.toggle('viewing');
    $('switch').textContent = viewing ? '편집하기' : '미리보기';
    if (viewing) update(activeTarget);
  };
  window.addEventListener('beforeunload', event => {
    if (dirty) { event.preventDefault(); event.returnValue = ''; }
  });
  preview.onload = () => update('cover');
  const frames = window.makeFrameEditor({draft,pathFor,changed,cropChanged,photoJpeg,setBusy,status});
  window.connectWeddingEditor({
    status, setBusy, validDraft,
    publish: (client, progress) => client.publish(published, draft, blobs, progress, frames.output()),
    saved: result => {
      if (result) {
        published = result.data;
        draft.photos.forEach((p,i) => { p.file = published.photos[i].file; });
        draft.cover = published.cover;
        draft.ending = published.ending;
        frames.saved(JSON.parse(JSON.stringify(published.share)));
        blobs.clear();
      }
      dirty = false;
    }
  });
  renderPeople();
  renderAccounts();
  renderPhotos();
  update();
})();
