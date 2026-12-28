// Position is a percentage of the available travel, just like CSS object-position.
// The same anchor is used when scaling, so the public cover and the editor agree.
(() => {
  'use strict';
  const width = 1200, height = 600;
  const clamp = (n,min,max,fallback) => Number.isFinite(n) ? Math.max(min,Math.min(n,max)) : fallback;
  function crop(value = {}) {
    return {fit:value.fit === 'contain' ? 'contain' : 'cover', x:clamp(value.x,0,100,50),
      y:clamp(value.y,0,100,50), zoom:clamp(value.zoom,1,3,1)};
  }
  function place(img, value) {
    const view = crop(value);
    const anchor = view.x + '% ' + view.y + '%';
    img.style.objectFit = view.fit;
    img.style.objectPosition = anchor;
    img.style.transformOrigin = anchor;
    img.style.transform = 'scale(' + view.zoom + ')';
  }
  function rect(iw,ih,w,h,value) {
    const view = crop(value);
    const fit = view.fit === 'contain' ? Math.min : Math.max;
    const scale = fit(w / iw, h / ih) * view.zoom;
    const dw = iw * scale, dh = ih * scale;
    return {left:(w - dw) * view.x / 100, top:(h - dh) * view.y / 100, width:dw, height:dh};
  }
  function source(data) {
    // Invitations predating share settings used the original cover.
    if (!data.share) return data.cover || data.photos[0]?.file;
    return data.share.custom || data.share.photo;
  }
  function defaults(data) {
    const [year,month,day] = data.date.split('-').map(Number);
    const weekday = '일월화수목금토'[new Date(Date.UTC(year,month-1,day)).getUTCDay()];
    const date = year + '년 ' + month + '월 ' + day + '일 ' + weekday + '요일';
    return {title:data.groom.name + ' · ' + data.bride.name + '의 결혼식에 초대합니다',
      description:[date,data.venue].filter(Boolean).join(' · ')};
  }
  function copy(data) {
    const auto = defaults(data);
    return {title:data.share?.title?.trim() || auto.title,
      description:data.share?.description?.trim() || auto.description};
  }
  function link(data,site) {
    const url = new URL(site);
    if (data.share?.version) url.searchParams.set('card',data.share.version);
    return url.href;
  }
  function content(data,site) {
    const file = data.share?.image || source(data);
    const result = copy(data);
    if (file) result.imageUrl = new URL('photos/' + encodeURIComponent(file),site).href;
    if (data.share?.image) Object.assign(result,{imageWidth:width,imageHeight:height});
    return result;
  }
  window.weddingCard = {width,height,crop,place,rect,source,defaults,copy,link,content};
})();
