(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const card = window.weddingCard;
  const defaultCover = () => card.crop({y:20});
  const defaultShare = () => card.crop({fit:'contain'});
  const once = n => Math.round(n*10)/10;

  function frame(kind,view,onChange) {
    const title = labels[kind];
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
    tools.querySelector('.reset-frame').onclick = () => change(defaultView(kind));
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

  const labels = {cover:'표지', share:'공유', ending:'마지막'};
  const defaultView = kind => kind === 'cover' ? defaultCover() : kind === 'share' ? defaultShare() : card.crop();
  window.makeFrameEditor = ({draft,pathFor,changed,cropChanged,photoJpeg,setBusy,status}) => {
    // Pin legacy selections once, before any gallery edits.
    const oldFocus = {top:{y:0},bottom:{y:100},left:{x:0},right:{x:100},center:{y:50}};
    for (const kind of ['cover','ending']) {
      const photo = draft.photos.find(p => p.file === draft[kind]);
      draft[kind+'Crop'] = card.crop(draft[kind+'Crop'] || oldFocus[photo?.position] || defaultView(kind));
    }
    draft.share = {title:'',description:'',...draft.share};
    draft.share.custom = card.source(draft) || draft.cover || '';
    draft.share.photo = '';
    draft.share.crop = card.crop(draft.share.crop || defaultShare());
    const uploads = new Map(), urls = new Map();
    const source = kind => kind === 'share' ? draft.share.custom : draft[kind];
    const src = kind => urls.get(kind) || (source(kind) && pathFor({file:source(kind)}));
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
    const previews = {};
    function refresh() {
      for (const kind of Object.keys(labels)) {
        $(kind+'-source').textContent = uploads.has(kind) ? '새 사진 선택됨' : source(kind) ? '현재 사진' : '사진을 올려 주세요';
        previews[kind](src(kind));
      }
      renderText();
    }
    for (const kind of Object.keys(labels)) {
      const owner = kind === 'share' ? draft.share : draft;
      const cropKey = kind === 'share' ? 'crop' : kind+'Crop';
      const fileKey = kind === 'share' ? 'custom' : kind;
      previews[kind] = frame(kind, () => owner[cropKey], cropChanged);
      const input = $(kind+'-upload');
      $('pick-'+kind).onclick = () => {
        input.value = '';
        input.click();
      };
      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        setBusy(true);
        try {
          if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw Error();
          const blob = await photoJpeg(file);
          const url = URL.createObjectURL(blob);
          if (urls.has(kind)) URL.revokeObjectURL(urls.get(kind));
          uploads.set(kind,blob);
          urls.set(kind,url);
          owner[fileKey] = 'new-' + kind + '.jpg';
          owner[cropKey] = defaultView(kind);
          refresh();
          changed(kind === 'share' ? 'sharing' : kind);
          status(labels[kind] + ' 사진을 선택했습니다. 반영하기를 누르면 공개됩니다.');
        } catch {
          status(labels[kind] + ' 사진을 읽을 수 없습니다. JPG, PNG, WebP 사진을 선택해 주세요.');
        } finally { setBusy(false); }
      };
    }
    refresh();
    return {
      renderText,
      previewURLs: () => ({cover:urls.get('cover'), ending:urls.get('ending')}),
      output: () => ({uploads, thumbnail:() => window.cardOutput.jpeg(src('share'),draft.share.crop)}),
      saved(share) {
        // Keep local previews until Pages has served the new files.
        Object.assign(draft.share,share);
        uploads.clear();
        refresh();
      }
    };
  };
})();
