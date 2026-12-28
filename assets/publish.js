(() => {
  'use strict';
  const api = 'https://api.github.com/repos/quokka-hunter/wedding-invitation';
  const branch = 'gh-pages';
  const site = 'https://quokka-hunter.github.io/wedding-invitation/';
  const canPublish = window === window.top && location.href.split(/[?#]/)[0] === site + 'edit.html';
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const same = (x,y) => JSON.stringify(x) === JSON.stringify(y);
  const containsToken = data => /github_pat_|gh[pousr]_[a-zA-Z0-9]{12,}/i.test(JSON.stringify(data));
  const configSource = data => '// edit.html에서 수정할 수 있습니다. 공개할 정보만 입력하세요.\nwindow.WEDDING = ' +
    JSON.stringify(data,null,2) + ';\n';

  class PublishError extends Error {
    constructor(code, message) { super(message); this.code = code; }
  }
  const conflict = () => new PublishError('conflict',
    '다른 곳에서 먼저 수정했습니다. 최신 편집기를 새 탭에서 열어 확인해 주세요. 지금 입력한 내용은 이 탭에 남아 있습니다.');
  const unreadable = () => new PublishError('invalid',
    '저장소에 있는 청첩장 정보를 확인할 수 없습니다. 파일을 덮어쓰지 않았습니다.');
  function id(sha) {
    if (!/^[0-9a-f]{40}$/.test(sha)) throw unreadable();
    return sha;
  }
  function photoPath(name) {
    if (!/^[^/\\\x00-\x1f]+\.(jpe?g|png|webp)$/i.test(name)) throw unreadable();
    return 'photos/' + name;
  }
  function blobText(blob) {
    return new TextDecoder().decode(Uint8Array.from(atob(blob.content), c => c.charCodeAt(0)));
  }
  function settings(blob) {
    // Only parse the data, never execute script text returned by the GitHub API.
    try {
      const text = blobText(blob);
      const source = text.replace(/^(?:\s*\/\/[^\n]*\n)*\s*window\.WEDDING\s*=\s*/, '').replace(/;\s*$/, '');
      return JSON.parse(source);
    } catch { throw unreadable(); }
  }
  function base64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(new PublishError('photo', '사진을 읽을 수 없습니다. 다시 선택해 주세요.'));
      reader.readAsDataURL(blob);
    });
  }
  function client(token) {
    if (!canPublish) throw new PublishError('origin', '공식 청첩장 편집기에서만 반영할 수 있습니다.');
    if (!/^github_pat_[a-zA-Z0-9_]{20,}$/.test(token)) {
      throw new PublishError('auth', 'github_pat_로 시작하는 GitHub 세분화 토큰을 입력해 주세요.');
    }
    async function request(path, body, method = body ? 'POST' : 'GET') {
      const headers = {Accept:'application/vnd.github+json', Authorization:'Bearer ' + token};
      if (body) headers['Content-Type'] = 'application/json';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      let response;
      try {
        response = await fetch(api + path, {
          method, headers, body:body ? JSON.stringify(body) : undefined,
          signal:controller.signal, redirect:'error', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer'
        });
        if (response.ok) return await response.json();
      } catch {
        throw new PublishError('network', 'GitHub에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 반영해 주세요.');
      } finally { clearTimeout(timeout); }
      if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0' ||
          response.headers.has('retry-after')) {
        throw new PublishError('limit','GitHub 요청이 일시적으로 제한되었습니다. 잠시 후 다시 시도해 주세요.');
      }
      if (response.status === 401) throw new PublishError('auth','토큰이 올바르지 않거나 만료됐습니다. 새 토큰으로 연결해 주세요.');
      if ([403,404].includes(response.status)) throw new PublishError('auth',
        'wedding-invitation 저장소 선택과 Contents의 Read and write 권한을 확인한 뒤 다시 연결해 주세요.');
      if (method === 'PATCH' && [409,422].includes(response.status)) throw conflict();
      throw new PublishError('github', 'GitHub가 변경을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요. (' + response.status + ')');
    }
    const head = async () => id((await request('/git/ref/heads/' + branch)).object?.sha);
    async function read() {
      const parent = await head();
      const tree = id((await request('/git/commits/' + parent)).tree?.sha);
      const listing = await request('/git/trees/' + tree + '?recursive=1');
      if (listing.truncated) throw unreadable();
      const files = new Map(listing.tree.filter(e => e.mode === '100644' && e.type === 'blob').map(e => [e.path,e.sha]));
      const data = settings(await request('/git/blobs/' + id(files.get('invitation.js'))));
      return {parent, tree, files, data};
    }
    // Only the branch update publishes the tree. Never force a concurrent edit off the branch.
    async function push(commit) {
      try {
        const result = await request('/git/refs/heads/' + branch, {sha:commit,force:false}, 'PATCH');
        if (result.object?.sha !== commit) throw new PublishError('network','');
      } catch (err) {
        if (err.code !== 'network') throw err;
        // A lost response may mean the write already succeeded.
        let current;
        try { current = await head(); } catch { /* Leave the outcome unconfirmed. */ }
        if (current !== commit) throw new PublishError('unknown',
          'GitHub의 최종 응답을 받지 못했습니다. 저장소와 배포 상태를 확인한 뒤 다시 시도해 주세요.');
      }
    }
    async function publish(base, draft, blobs, progress, assets) {
      const data = clone(draft);
      for (const photo of data.photos) delete photo.preview;
      if (containsToken(data)) throw new PublishError('secret','공개할 내용에서 GitHub 토큰을 지워 주세요.');
      if (same(data,base) && !blobs.size) return null;
      progress('GitHub의 최신 내용 확인 중');
      const current = await read();
      if (!same(current.data, base)) throw conflict();
      const {parent, tree, files} = current;
      const edits = new Map();
      const add = (path, sha) => {
        if (files.get(path) !== sha) edits.set(path, {path, mode:'100644', type:'blob', sha});
      };
      const upload = async blob => id((await request('/git/blobs', {
        encoding:'base64',content:await base64(blob)
      })).sha);
      // Reuse existing Git blobs when reordering or changing the cover. Content-addressed
      // names keep previously cached images from replacing a new photo after publication.
      const renamed = new Map();
      const kept = new Set();
      let count = 0;
      for (const photo of data.photos) {
        const name = photo.file;
        const blob = blobs.get(name);
        const path = photoPath(name);
        let sha;
        if (blob) {
          progress('사진 올리는 중 · ' + (++count) + ' / ' + blobs.size);
          sha = await upload(blob);
        } else {
          sha = id(files.get(path));
        }
        // Preserve the original when the legacy cover alias is reassigned.
        if (blob || (name === 'cover.jpg' && name !== data.cover)) {
          const stem = 'photo-' + sha;
          let suffix = 1;
          photo.file = stem + '.jpg';
          while (kept.has(photoPath(photo.file)) || draft.photos.some(p => p.file === photo.file)) {
            photo.file = stem + '-' + (++suffix) + '.jpg';
          }
          add(photoPath(photo.file), sha);
        }
        if (name === data.cover) add('photos/cover.jpg', sha);
        kept.add(photoPath(photo.file));
        renamed.set(name, photo.file);
      }
      data.cover = renamed.get(data.cover);
      data.ending = renamed.get(data.ending);
      if (!data.cover || !data.ending) throw unreadable();
      if (data.share) {
        const card = window.weddingCard, out = window.cardOutput;
        const before = base.share || {}, share = data.share;
        share.photo = renamed.get(share.photo) || '';
        const detached = share.custom && base.photos.some(p => p.file === share.custom);
        if (assets?.original || detached) {
          progress('공유 전용 사진 저장 중');
          // Keep a saved gallery original before its old path is replaced or removed.
          const sha = detached ? id(files.get(photoPath(share.custom))) : await upload(assets.original);
          share.custom = 'share-source-' + sha + '.jpg';
          add(photoPath(share.custom),sha);
        } else if (share.custom && !files.has(photoPath(share.custom))) throw unreadable();
        if (!before.image || !files.has(photoPath(before.image)) || !out.samePicture(base,draft)) {
          progress('공유 사진에 선택한 구도 적용 중');
          let jpg;
          try { jpg = await assets.thumbnail(); }
          catch { throw new PublishError('photo','공유 사진을 불러오지 못했습니다. 사진을 다시 선택해 주세요.'); }
          const sha = await upload(jpg);
          share.image = 'share-' + sha + '.jpg';
          add(photoPath(share.image),sha);
        } else share.image = before.image;
        for (const old of [before.image, before.custom]) {
          if (/^share-(?:source-)?[0-9a-f]{40}\.jpg$/.test(old) && old !== share.image && old !== share.custom &&
              files.has(photoPath(old)) && !kept.has(photoPath(old))) add(photoPath(old),null);
        }
        // The native Kakao button and pasted URLs must see the same card in one commit.
        if (!before.version || !same(card.content(base,site),card.content(data,site))) {
          progress('카카오톡과 링크 미리보기 업데이트 중');
          share.version = Date.now().toString(36);
          const path = 'index.html';
          const html = blobText(await request('/git/blobs/' + id(files.get(path))));
          let content;
          try { content = out.index(html,data,site); }
          catch { throw new PublishError('html','공유 카드 영역을 찾지 못해 저장을 중단했습니다. 편집기를 새로 열어 주세요.'); }
          if (content !== html) edits.set(path,{path,mode:'100644',type:'blob',content});
        }
      }
      // Remove only previously listed editor-managed pictures, never unrelated files.
      for (const old of base.photos) {
        const path = photoPath(old.file);
        if (/^photo-(?:[a-f0-9]{40}(?:-\d+)?|\d{2})\.jpg$/.test(old.file) && files.has(path) && !kept.has(path)) add(path, null);
      }
      if (same(data,base) && !edits.size) return null;
      progress('사진과 글을 한 번에 저장하는 중');
      const source = configSource(data);
      const change = {path:'invitation.js',mode:'100644',type:'blob',content:source};
      const nextTree = id((await request('/git/trees', {base_tree:tree,tree:[change,...edits.values()]})).sha);
      if (nextTree === tree) return null;
      const commit = id((await request('/git/commits', {
        message:'청첩장 편집기에서 내용 반영', tree:nextTree, parents:[parent]
      })).sha);
      await push(commit);
      return {data, source, commit};
    }
    return {head,publish};
  }

  async function waitForPage(result, signal) {
    const until = Date.now() + 150000;
    while (!signal.aborted && Date.now() < until) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      if (signal.aborted) return false;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await fetch('invitation.js?check=' + result.commit + '-' + Date.now(), {
          credentials:'omit', cache:'no-store', redirect:'error', signal:controller.signal
        });
        if (response.ok && (await response.text()).trim() === result.source.trim()) return true;
      } catch { /* Pages can be briefly unavailable between deployments. */ }
      finally { clearTimeout(timer); }
    }
    return false;
  }

  window.weddingPublisher = {site,canPublish,client,waitForPage,containsToken,configSource};
})();
