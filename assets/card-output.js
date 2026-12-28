// Browser-only output for both the one-click publisher and manual ZIP backups.
(() => {
  'use strict';
  const card = window.weddingCard;
  function draw(ctx,img,view) {
    const {width,height} = card;
    const r = card.rect(img.naturalWidth,img.naturalHeight,width,height,view);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,width,height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img,r.left,r.top,r.width,r.height);
  }
  async function jpeg(src, view) {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = card.width;
    canvas.height = card.height;
    draw(canvas.getContext('2d'),img,view);
    const output = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',.92));
    canvas.width = canvas.height = 1;
    if (!output) throw Error('공유 사진을 만들 수 없습니다.');
    return output;
  }
  const escape = value => String(value).replace(/&/g,'&amp;').replace(/"/g,'&quot;')
    .replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\r?\n/g,'&#10;');
  // URL scrapers need static Open Graph tags. Patch only the bounded meta block in
  // the latest index, leaving the rest of the deployment (including scripts) intact.
  function index(html, data, site) {
    const start = '<!-- invitation-card:start -->', end = '<!-- invitation-card:end -->';
    const a = html.indexOf(start), b = html.indexOf(end);
    if (a < 0 || b <= a || html.indexOf(start,a+1) !== -1 || html.indexOf(end,b+1) !== -1) {
      throw Error('공유 정보 영역을 찾지 못했습니다.');
    }
    const {title,description,imageUrl} = card.content(data,site);
    const lines = [
      '<meta name="description" content="' + escape(description) + '">',
      '<meta property="og:title" content="' + escape(title) + '">',
      '<meta property="og:description" content="' + escape(description) + '">',
      '<meta property="og:image" content="' + escape(imageUrl) + '">',
      '<meta property="og:image:width" content="' + card.width + '">',
      '<meta property="og:image:height" content="' + card.height + '">'
    ];
    return html.slice(0,a + start.length) + '\n  ' + lines.join('\n  ') + '\n  ' + html.slice(b);
  }
  function samePicture(a,b) {
    return card.source(a) === card.source(b) &&
      JSON.stringify(card.crop(a.share?.crop)) === JSON.stringify(card.crop(b.share?.crop));
  }
  window.cardOutput = {draw, jpeg, index, samePicture};
})();
