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
    const title = data.groom.name + ' · ' + data.bride.name + '의 결혼식에 초대합니다';
    const [year, month, day] = data.date.split('-').map(Number);
    const weekday = '일월화수목금토'[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
    const date = year + '년 ' + month + '월 ' + day + '일 ' + weekday + '요일';
    const description = [date, data.venue].filter(Boolean).join(' · ');
    if (ready) {
      const link = {mobileWebUrl:url, webUrl:url};
      const cover = data.cover || data.photos[0]?.file;
      const payload = cover ? {
        objectType:'feed',
        content:{title, description, imageUrl:new URL('photos/' + encodeURIComponent(cover), url).href, link},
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
