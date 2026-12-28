(() => {
  'use strict';
  // Load Kakao only for a configured public page. Keep editor drafts local.
  let ready = false;
  const key = window.WEDDING.kakaoJsKey?.trim();
  if (key && window === window.parent && location.protocol === 'https:') {
    const sdk = document.createElement('script');
    sdk.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
    sdk.integrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';
    sdk.crossOrigin = 'anonymous';
    sdk.async = true;
    sdk.onload = () => {
      try {
        const kakao = window.Kakao;
        if (!kakao.isInitialized()) kakao.init(key);
        ready = kakao.isInitialized() && typeof kakao.Share?.sendDefault === 'function';
      } catch {
        ready = false;
      }
    };
    document.head.append(sdk);
  }

  window.shareWeddingOnKakao = async (data, url, fallback) => {
    const content = window.weddingCard.content(data,url);
    const {title,description} = content;
    if (ready) {
      const link = {mobileWebUrl:url, webUrl:url};
      const payload = content.imageUrl ? {
        objectType:'feed',
        content:{...content, link},
        buttons:[{title:'청첩장 보기', link}]
      } : {objectType:'text', text:title + '\n' + description, link, buttonTitle:'청첩장 보기'};
      try {
        // Keep the call in the original user gesture so the picker is not blocked.
        await window.Kakao.Share.sendDefault(payload);
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({title, text:title + '\n' + description, url});
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    fallback();
  };
})();
