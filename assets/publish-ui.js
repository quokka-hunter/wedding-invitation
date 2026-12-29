(() => {
  'use strict';
  const $ = id => document.getElementById(id);

  window.connectWeddingEditor = ({status, setBusy, validDraft, publish, saved}) => {
    const publisher = window.weddingPublisher;
    const dialog = $('github'), input = $('token');
    const credentialId = 'quokka-hunter/wedding-invitation';
    const preference = 'wedding-invitation:use-password-manager';
    const manager = window.PasswordCredential && navigator.credentials;
    let client = null, pending = false, connecting = false, watcher = null;

    // The preference is a boolean. The editor never persists the token in web storage.
    function useManager(value) {
      try {
        if (value === true) localStorage.setItem(preference, '1');
        if (value === false) localStorage.removeItem(preference);
        return manager && localStorage.getItem(preference) === '1';
      } catch { return false; }
    }
    function connection(next) {
      client = next;
      $('connect').textContent = next ? '연결 해제' : '연결하기';
      $('connection-label').textContent = next ? 'GitHub 연결됨' : 'GitHub 연결';
      $('connection-hint').textContent = next ? '반영하기를 누르면 하객 화면도 업데이트됩니다.' :
        useManager() ? '반영할 때 비밀번호 관리자에서 연결 정보를 불러옵니다.' :
          '처음 한 번 연결하면 이 탭에서 바로 반영할 수 있어요.';
    }
    function display(state,title,note,commit) {
      const panel = $('activity');
      panel.hidden = false;
      panel.dataset.state = state;
      $('activity-title').textContent = title;
      $('activity-note').textContent = note;
      $('commit-link').hidden = !commit;
      if (commit) $('commit-link').href = 'https://github.com/quokka-hunter/wedding-invitation/commit/' + commit;
      $('refresh-link').hidden = state !== 'conflict';
      $('live-link').hidden = !commit;
      if (commit) $('live-link').href = publisher.site + '?v=' + commit.slice(0,10);
    }
    function ask(andPublish, error = '') {
      pending = andPublish;
      $('authorize').textContent = pending ? '연결하고 반영하기' : '연결하기';
      $('auth-error').textContent = error;
      $('remember').checked = !!useManager();
      dialog.showModal();
      if (error) input.focus();
    }
    async function restore() {
      if (!useManager()) return null;
      try {
        const stored = await manager.get({password:true, mediation:'optional'});
        if (stored?.id === credentialId) return publisher.client(stored.password);
      } catch { /* The user can still connect manually. */ }
      return null;
    }
    async function connect(andPublish) {
      setBusy(true);
      const stored = await restore();
      setBusy(false);
      if (!stored) return ask(andPublish);
      if (!andPublish) {
        try { setBusy(true); await stored.head(); }
        catch (err) { useManager(false); return ask(false, err.message); }
        finally { setBusy(false); }
      }
      connection(stored);
      if (andPublish) await apply();
    }
    $('connect').onclick = () => {
      if (!client) return connect(false);
      const wasSaved = useManager();
      useManager(false);
      connection(null);
      status(wasSaved ? '자동 연결을 해제했습니다. 저장한 토큰은 브라우저의 비밀번호 관리자에서 삭제할 수 있습니다.' :
        '이 탭에서 GitHub 연결을 해제했습니다.');
    };
    $('cancel-auth').onclick = () => dialog.close();
    dialog.oncancel = event => { if (connecting) event.preventDefault(); };
    dialog.onclose = () => { input.value = ''; };
    $('credentials').onsubmit = async event => {
      event.preventDefault();
      if (connecting) return;
      connecting = true;
      $('credentials').inert = true;
      $('auth-error').textContent = 'GitHub 연결을 확인하고 있습니다.';
      try {
        const token = input.value.trim();
        const next = publisher.client(token);
        await next.head();
        useManager(false);
        if (manager && $('remember').checked) {
          try {
            await manager.store(new PasswordCredential({id:credentialId, name:'청첩장 편집', password:token}));
            useManager(true);
          } catch { status('비밀번호 관리자에 저장하지 못해 이 탭에서만 연결됩니다.'); }
        }
        connection(next);
        input.value = '';
        dialog.close();
      } catch (err) {
        $('auth-error').textContent = err.code ? err.message : '연결하지 못했습니다. 토큰을 확인해 주세요.';
        return;
      } finally {
        connecting = false;
        $('credentials').inert = false;
      }
      if (pending) await apply();
    };

    async function watch(result) {
      const check = new AbortController();
      watcher = check;
      const {commit} = result;
      display('waiting','GitHub에 저장했습니다','페이지 업데이트를 확인하고 있습니다. 이 탭을 닫아도 배포는 계속됩니다.',commit);
      status('GitHub 저장 완료 · 하객 화면 업데이트를 확인하고 있습니다.');
      const live = await publisher.waitForPage(result, check.signal);
      if (check.signal.aborted) return;
      watcher = null;
      if (live) {
        // Notify other tabs without persisting any draft, photo or credential.
        try { localStorage.setItem('wedding-invitation:deployed', String(Date.now())); }
        catch { /* Guest tabs also recheck on resume and while visible. */ }
      }
      const title = live ? '청첩장에 반영됐습니다' : 'GitHub 저장 완료 · 배포 확인 대기';
      const note = live ? '기존 링크에서도 최신 사진과 글을 볼 수 있습니다. 이미 보낸 카카오톡 메시지의 미리보기는 그대로 남을 수 있습니다.' :
        '아직 새 버전을 확인하지 못했습니다. 잠시 후 청첩장을 열거나 GitHub Actions에서 배포 상태를 확인하세요.';
      display(live ? 'success' : 'waiting', title, note, commit);
      status(title);
    }
    async function apply() {
      if (!validDraft()) return;
      if (!client) return connect(true);
      watcher?.abort();
      setBusy(true);
      $('save').textContent = '반영 중…';
      try {
        const result = await publish(client, message => {
          display('waiting', message,'창을 닫지 말고 잠시 기다려 주세요.');
          status(message, true);
        });
        saved(result);
        if (result) void watch(result);
        else {
          display('success','변경 사항이 없습니다','현재 공개한 내용과 같습니다.');
          status('변경 사항이 없습니다.');
        }
      } catch (err) {
        const message = err.code ? err.message : '반영하지 못했습니다. 입력 내용을 확인한 뒤 다시 시도해 주세요.';
        const title = err.code === 'unknown' ? '저장 결과 확인 필요' : '반영을 중단했습니다';
        display(err.code === 'conflict' ? 'conflict' : 'error', title, message);
        status(message);
        if (err.code === 'auth') {
          useManager(false);
          connection(null);
          ask(true, message);
        }
      } finally {
        $('save').textContent = '반영하기';
        setBusy(false);
      }
    }
    $('save').onclick = apply;
    $('remember-option').hidden = !manager;
    connection(null);
    setBusy(false);
    if (!publisher.canPublish) {
      $('connection-label').textContent = '파일로 편집 중';
      $('connection-hint').textContent = '바로 반영하려면 GitHub Pages의 편집기를 열어 주세요.';
      const link = document.createElement('a');
      link.href = publisher.site + 'edit.html';
      link.textContent = '편집기 열기 ↗';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      $('connect').hidden = true;
      $('connect').after(link);
    }
  };
})();
