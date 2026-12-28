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
    const value = {...draft, date:draft.date || window.WEDDING.date};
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
    if (kind === 'cover') {
      activeTarget = 'cover';
      preview.contentWindow.postMessage({type:'cover-crop', value:draft.coverCrop},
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
    frames.replace(photo.file);
    release(photo);
    if (draft.ending === photo.file) draft.ending = photos.at(-1)?.file || '';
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
  function renderPhotos() {
    frames.refresh();
    $('sample-warning').hidden = !hasSamples();
    const photos = draft.photos;
    $('photos').replaceChildren();
    $('photo-count').textContent = '· ' + photos.length + '장';
    photos.forEach((photo,i) => {
      const card = node('div','','photo');
      const thumb = node('img');
      thumb.src = pathFor(photo);
      thumb.alt = photo.alt;
      const tools = node('div','','photo-info');
      const row = node('div','','row');
      const pick = (key, label, jump) => {
        const btn = action(label, () => {
          if (key === 'cover') {
            frames.setCover(photo.file);
            $('cover-settings').open = true;
            $('cover-settings').scrollIntoView({block:'start'});
          } else draft[key] = photo.file;
          renderPhotos();
          changed(jump);
        });
        btn.setAttribute('aria-pressed', String(draft[key] === photo.file));
        return btn;
      };
      const move = (by, label) => {
        const btn = action(label, () => {
          photos.splice(i, 1);
          photos.splice(i + by, 0, photo);
          renderPhotos();
          changed('gallery');
        });
        btn.setAttribute('aria-label', (i+1) + '번 사진 ' + (by === 1 ? '뒤로' : '앞으로'));
        btn.disabled = !photos[i+by];
        return btn;
      };
      row.append(node('small', (i+1) + '번'), pick('cover','표지','cover'), pick('ending','마지막','ending'),
        move(-1,'↑'), move(1,'↓'));
      const ops = node('div','','row');
      const position = node('select');
      position.setAttribute('aria-label', '마지막 사진 자르기 기준');
      for (const [value,label] of [['center','가운데'],['top','위쪽'],['bottom','아래쪽'],['left','왼쪽'],['right','오른쪽']]) {
        position.add(new Option(label, value));
      }
      position.value = photo.position || 'center';
      position.oninput = () => {
        photo.position = position.value;
      };
      if (draft.ending === photo.file) ops.append(node('small','맺음말 위치'),position);
      ops.append(action('교체', () => selectPhotos(photo)),
        action('삭제', () => { remove(photo); renderPhotos(); changed('gallery'); }, 'remove'));
      const desc = field('사진 설명',photo,'alt');
      desc.querySelector('input').placeholder = '선택 사항';
      tools.append(row, ops, desc);
      card.dataset.index = i;
      const inspect = action('', () => update('gallery', i), 'thumbnail');
      inspect.append(thumb);
      inspect.setAttribute('aria-label', (i+1) + '번 사진 미리보기');
      card.append(inspect,tools);
      $('photos').append(card);
    });
  }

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
      frames.replace(previous.file,next.file);
      if (draft.ending === previous.file) draft.ending = next.file;
      photos.splice(photos.indexOf(previous),1,next);
      release(previous);
    } else {
      if (isSample) photos.splice(0).forEach(photo => { frames.replace(photo.file); release(photo); });
      const firstBatch = !photos.length;
      photos.push(...additions);
      if (firstBatch) {
        frames.setCover(photos[0].file);
        draft.ending = photos.at(-1).file;
      }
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
    {
      // Keep backup paths independent of the original list when the cover changes.
      const renamed = new Map();
      let i = 0;
      for (const photo of data.photos) {
        const name = photo.file === data.cover ? 'cover.jpg' : 'photo-' + String(++i).padStart(2,'0') + '.jpg';
        let jpg = blobs.get(photo.file);
        if (!jpg && /\.jpe?g$/i.test(photo.file) && location.protocol !== 'file:') {
          const response = await fetch(pathFor(photo), {cache:'no-store'});
          if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw Error('Photo unavailable');
          jpg = await response.blob();
        }
        if (!jpg) jpg = await photoJpeg(pathFor(photo));
        renamed.set(photo.file, name);
        files.push(['photos/' + name, jpg]);
      }
      data.cover = renamed.get(data.cover);
      data.ending = renamed.get(data.ending);
      data.share.photo = renamed.get(data.share.photo) || '';
      data.photos.forEach(p => { p.file = renamed.get(p.file); delete p.preview; });
    }
    data.share.version = Date.now().toString(36);
    if (data.share.custom) {
      let original = media.original;
      if (!original) {
        const response = await fetch(pathFor({file:data.share.custom}),{cache:'no-store'});
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw Error('Photo unavailable');
        original = await response.blob();
      }
      data.share.custom = 'share-source-' + data.share.version + '.jpg';
      files.push(['photos/' + data.share.custom, original]);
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
    if (!draft.photos.length) { status('표지에 사용할 사진을 한 장 이상 선택해 주세요.'); return false; }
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
    const jump = e.target.dataset.prop === 'name' ? 'letter' : e.target.getAttribute('aria-label') === '마지막 사진 자르기 기준' || name === 'closing' ? 'ending' : name === 'date' ? 'month' :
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
  const frames = window.makeFrameEditor({draft,blobs,pathFor,changed,cropChanged,renderPhotos,photoJpeg,setBusy,status});
  window.connectWeddingEditor({
    status, setBusy, validDraft,
    publish: (client, progress) => client.publish(published, draft, blobs, progress, frames.output()),
    saved: result => {
      if (result) {
        published = result.data;
        draft.photos.forEach((p,i) => { p.file = published.photos[i].file; });
        draft.cover = published.cover;
        draft.ending = published.ending;
        draft.share = JSON.parse(JSON.stringify(published.share));
        blobs.clear();
        frames.refresh();
      }
      dirty = false;
    }
  });
  renderPeople();
  renderAccounts();
  renderPhotos();
  update();
})();
