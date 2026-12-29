// Give the editable data a fresh URL even when the browser has cached the HTML.
// Ordered dynamic scripts let the invitation continue working from a local copy.
(() => {
  const editor = document.currentScript.dataset.view === 'editor';
  const settings = 'invitation.js' + (location.protocol === 'file:' ? '' : '?v=' + Date.now());
  const files = editor ? ['assets/publish.js?v=7', 'assets/editor.js?v=7']
    : ['assets/kakao-share.js?v=6', 'assets/page.js?v=11'];
  for (const src of [settings, ...files]) {
    const script = document.createElement('script');
    script.async = false;
    script.src = src;
    script.onerror = () => {
      const error = document.createElement('p');
      error.setAttribute('role','alert');
      error.textContent = '청첩장을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.';
      document.body.prepend(error);
    };
    document.head.append(script);
  }
})();
