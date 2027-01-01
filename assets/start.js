// All guest URLs (including old ?card= and ?v= links) use the same current data.
(() => {
  'use strict';
  const editor = document.currentScript.dataset.view === 'editor';
  const local = location.protocol === 'file:';
  const preview = window !== window.parent && new URLSearchParams(location.search).has('preview');
  const settings = () => 'invitation.js' + (local ? '' : '?v=' + Date.now());
  const files = editor ? ['assets/publish.js?v=8', 'assets/editor.js?v=8']
    : ['assets/kakao-share.js?v=6', 'assets/page.js?v=15'];
  function start(scripts) {
    for (const src of scripts) {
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
  }

  // Never refresh an editor or a draft preview behind the user's back.
  if (editor || preview || local) return start([settings(), ...files]);

  async function latest(signal) {
    const response = await fetch(settings(), {
      cache:'no-store', credentials:'omit', redirect:'error', signal
    });
    if (!response.ok) throw Error('Invitation unavailable');
    const source = (await response.text()).replace(/^(?:\s*\/\/[^\n]*\n)*\s*window\.WEDDING\s*=\s*/, '').replace(/;\s*$/, '');
    const next = JSON.parse(source);
    if (!Array.isArray(next?.photos) || !next.photos.every(p => typeof p?.file === 'string') ||
        ![next.groom,next.bride].every(person => Array.isArray(person?.accounts)) ||
        !/^\d{4}-\d\d-\d\d$/.test(next.date)) throw Error('Incomplete invitation');
    return next;
  }
  window.watchInvitation = apply => {
    let pending, lastCheck = 0;
    async function refresh() {
      if (document.hidden || pending || Date.now() - lastCheck < 800) return;
      lastCheck = Date.now();
      const request = pending = new AbortController();
      const timer = setTimeout(() => request.abort(), 10000);
      try {
        const next = await latest(request.signal);
        if (!request.signal.aborted && JSON.stringify(next) !== JSON.stringify(window.WEDDING)) {
          apply(next);
          window.WEDDING = next;
        }
      } catch { /* Keep the last working invitation through offline or incomplete deployments. */ }
      finally {
        clearTimeout(timer);
        if (pending === request) pending = null;
      }
    }
    function pause() {
      pending?.abort();
      pending = null;
      lastCheck = 0;
    }
    document.addEventListener('visibilitychange', () => document.hidden ? pause() : refresh());
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    // The editor signals only after Pages has served the exact saved data.
    window.addEventListener('storage', event => {
      if (event.key === 'wedding-invitation:deployed') { pause(); refresh(); }
    });
    setInterval(refresh, 45000);
  };

  // Load the same data on first open and resume. Keep the ordered script
  // loader for webviews where fetch fails or is disabled.
  const first = new AbortController();
  const timer = setTimeout(() => first.abort(), 8000);
  latest(first.signal).then(data => {
    window.WEDDING = data;
    start(files);
  }, () => start([settings(), ...files])).finally(() => clearTimeout(timer));
})();
