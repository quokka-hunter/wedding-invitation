(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const card = window.weddingCard;
  const defaultCover = () => card.crop({y:20});
  const defaultShare = () => card.crop({fit:'contain'});
  const once = n => Math.round(n*10)/10;

  function frame(kind,view,onChange) {
    const title = kind === 'cover' ? '표지' : '공유';
    const box = $(kind + '-frame'), img = box.querySelector('img');
    const tools = $(kind + '-controls');
    tools.append($('crop-tools').content.cloneNode(true));
    const zoom = tools.querySelector('input');
    zoom.setAttribute('aria-label', title + ' 사진 확대');
    const modes = tools.querySelectorAll('[data-fit]');
    let dragging;
    function refresh() {
      const crop = view();
      card.place(img,crop);
      zoom.value = Math.round(100 * crop.zoom);
      tools.querySelector('.zoom-value').textContent = zoom.value + '%';
      zoom.setAttribute('aria-valuetext',zoom.value + '%');
      for (const button of modes) button.setAttribute('aria-pressed',String(crop.fit === button.dataset.fit));
    }
    function change(next) {
      const old = view();
      const value = card.crop({...old, ...next});
      if (JSON.stringify(old) === JSON.stringify(value)) return;
      Object.assign(old,value);
      refresh();
      onChange(kind);
    }
    for (const b of modes) b.onclick = () => change({fit:b.dataset.fit,x:50,y:50,zoom:1});
    tools.querySelector('.reset-frame').onclick = () => change(kind === 'cover' ? defaultCover() : defaultShare());
    zoom.oninput = e => {
      e.stopPropagation();
      change({zoom:Number(zoom.value)/100});
    };
    function travel() {
      const {width,height} = box.getBoundingClientRect();
      if (!img.naturalWidth || !width) return;
      const r = card.rect(img.naturalWidth,img.naturalHeight,width,height,view());
      return {width:width-r.width,height:height-r.height};
    }
    function pan(start,dx,dy) {
      const move = (n,step,length) => Math.abs(length) < 1 ? n : once(n+step*100/length);
      change({x:move(start.x,dx,start.width),y:move(start.y,dy,start.height)});
    }
    box.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      const room = travel();
      if (!room) return;
      box.setPointerCapture(event.pointerId);
      dragging = {...room,...view(),id:event.pointerId,left:event.clientX,top:event.clientY};
    };
    box.onpointermove = event => {
      if (dragging && dragging.id === event.pointerId) pan(dragging,event.clientX-dragging.left,event.clientY-dragging.top);
    };
    box.onlostpointercapture = box.onpointercancel = () => { dragging = null; };
    box.onkeydown = e => {
      const vector = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      const room = travel();
      if (!vector || !room) return;
      e.preventDefault();
      const d = e.shiftKey ? 15 : 3;
      pan({...room,...view()},vector[0]*d,vector[1]*d);
    };
    return src => {
      tools.hidden = box.hidden = !src;
      if (src && img.getAttribute('src') !== src) img.src = src;
      if (!src) img.removeAttribute('src');
      refresh();
    };
  }

  window.makeFrameEditor = ({draft, blobs, pathFor, changed, cropChanged, renderPhotos, photoJpeg, setBusy, status}) => {
    const coverPhoto = () => draft.photos.find(p => p.file === draft.cover) || draft.photos[0];
    const oldFocus = {top:{y:0},bottom:{y:100},left:{x:0},right:{x:100},center:{y:50}};
    draft.coverCrop = card.crop(draft.coverCrop || oldFocus[coverPhoto()?.position] || defaultCover());
    draft.share = {photo:'', custom:'', title:'', description:'', ...draft.share};
    // Pin the former default once when opening an older invitation.
    if (!draft.share.photo && !draft.share.custom) draft.share.photo = coverPhoto()?.file || '';
    draft.share.crop = card.crop(draft.share.crop || defaultShare());
    let extra = null, picking;
    const previewCover = frame('cover', () => draft.coverCrop, cropChanged);
    const previewShare = frame('share', () => draft.share.crop, cropChanged);
    const picker = $('picker');
    const title = $('share-title'), description = $('share-description');
    title.value = draft.share.title;
    description.value = draft.share.description;
    title.oninput = () => { draft.share.title = title.value.trim(); };
    description.oninput = () => { draft.share.description = description.value.trim(); };

    function renderText() {
      const model = {...draft, date:draft.date || window.WEDDING.date};
      const auto = card.defaults(model), copy = card.copy(model);
      title.placeholder = auto.title;
      description.placeholder = auto.description;
      $('card-title').textContent = copy.title;
      $('card-description').textContent = copy.description;
    }
    function shareSource() {
      if (draft.share.custom) return extra?.url || pathFor({file:draft.share.custom});
      const p = draft.photos.find(p => p.file === draft.share.photo);
      return p && pathFor(p);
    }
    function refresh() {
      const p = coverPhoto();
      const label = name => '웨딩 사진 ' + (draft.photos.findIndex(x => x.file === name)+1) + '번';
      $('cover-source').textContent = p ? label(p.file) : '웨딩 사진을 추가해 주세요.';
      $('share-source').textContent = draft.share.custom ? '공유 전용 사진' :
        draft.share.photo ? label(draft.share.photo) : '공유 사진을 선택해 주세요.';
      previewCover(p && pathFor(p));
      previewShare(shareSource());
      renderText();
    }
    function setCover(name) {
      if (name === draft.cover) return;
      draft.cover = name;
      draft.coverCrop = defaultCover();
    }
    function selectShare(name,upload = null) {
      if (!upload && !draft.share.custom && draft.share.photo === name) return;
      if (extra) URL.revokeObjectURL(extra.url);
      extra = upload;
      draft.share.custom = extra ? 'new-share.jpg' : '';
      draft.share.photo = name;
      draft.share.crop = defaultShare();
    }
    function replace(oldName,newName) {
      if (oldName === draft.cover) setCover(newName || draft.photos[0]?.file || '');
      if (oldName === draft.share.photo) {
        // Keep the original and its crop even when the gallery slot is replaced or removed.
        const blob = blobs.get(oldName);
        extra = blob ? {blob, url:URL.createObjectURL(blob)} : null;
        draft.share.custom = blob ? 'new-share.jpg' : oldName;
        draft.share.photo = '';
      }
    }
    function showPicker(kind) {
      picking = kind;
      const cover = kind === 'cover';
      $('picker-title').textContent = cover ? '표지 사진 선택' : '공유 사진 선택';
      $('share-options').hidden = cover;
      const selection = cover ? draft.cover : card.source(draft);
      const grid = $('photo-grid');
      grid.replaceChildren();
      draft.photos.forEach((p,i) => {
        const button = document.createElement('button'), img = document.createElement('img');
        button.type = 'button';
        button.setAttribute('aria-pressed',String(selection === p.file));
        button.setAttribute('aria-label',(i+1) + '번 웨딩 사진 선택');
        img.alt = '';
        img.src = pathFor(p);
        button.append(img,String(i+1));
        button.onclick = () => {
          picker.close();
          if (picking === 'cover') { setCover(p.file); renderPhotos(); changed('cover'); }
          else { selectShare(p.file); refresh(); changed('sharing'); }
        };
        grid.append(button);
      });
      if (!draft.photos.length) grid.textContent = '웨딩 사진을 먼저 추가해 주세요.';
      picker.showModal();
      picker.scrollTop = 0;
    }
    $('pick-cover').onclick = () => showPicker('cover');
    $('pick-share').onclick = () => showPicker('share');
    $('close-picker').onclick = () => picker.close();
    $('upload-share').onclick = () => {
      picker.close();
      $('share-upload').value = '';
      $('share-upload').click();
    };
    $('share-upload').onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      setBusy(true);
      try {
        if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw Error();
        const blob = await photoJpeg(file);
        selectShare('',{blob,url:URL.createObjectURL(blob)});
        refresh();
        changed('sharing');
      } catch { status('공유 사진을 읽을 수 없습니다. JPG, PNG, WebP 사진을 선택해 주세요.'); }
      finally { setBusy(false); }
    };
    function output() {
      return {
        original:draft.share.custom === 'new-share.jpg' ? extra?.blob : null,
        thumbnail:() => window.cardOutput.jpeg(shareSource(),draft.share.crop)
      };
    }
    return {refresh,renderText,setCover,replace,output};
  };
})();
