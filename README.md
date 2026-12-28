# wedding-invitation

[청첩장 열기](https://quokka-hunter.github.io/wedding-invitation/) · [편집기 열기](https://quokka-hunter.github.io/wedding-invitation/edit.html) · [QR 이미지](https://quokka-hunter.github.io/wedding-invitation/assets/invitation-qr.png) · [인쇄용 SVG](https://quokka-hunter.github.io/wedding-invitation/assets/invitation-qr.svg)

**배포 브랜치는 [gh-pages](https://github.com/quokka-hunter/wedding-invitation/tree/gh-pages)입니다.** 여기에서 바꾼 내용이 사이트에 반영됩니다. `main`에는 초기 제작본이 있습니다.

처음 올린 이름, 날짜, 연락처와 은행 정보는 모두 예시입니다. 사진 4장도 배치를 확인할 수 있도록 AI로 만든 예시입니다. 공유하기 전에 두 분의 정보로 바꿔 주세요.

## 편집기로 고치기

1. PC에서 [청첩장 편집기](https://quokka-hunter.github.io/wedding-invitation/edit.html)를 엽니다. 휴대폰에서는 상단 **미리보기**를 눌러 하객 화면을 확인할 수 있습니다.
2. 이름과 날짜, 초대 글, 혼주, 연락처, 계좌를 입력합니다. 예식장과 주소를 쓰면 오시는 길이 나타납니다. 지도 링크를 비워 두면 도로명 주소로 네이버지도를 검색합니다.
3. **웨딩 사진**에서 JPG, PNG 또는 WebP 파일을 선택합니다. 처음 여러 장을 추가하면 예시 사진이 모두 빠집니다. 사진별 **교체**로 한 장만 바꿀 수도 있습니다. **표지**와 **마지막**을 지정하고 ↑ ↓ 버튼으로 갤러리 순서를 정합니다.
4. **변경 파일 받기**를 누릅니다. 글만 바꾸면 `invitation.js` 한 개를 받습니다. 새 사진이나 표지가 포함되면 `wedding-update.zip`을 받습니다. 압축을 풀어 그 안의 `invitation.js`와 `photos` 폴더를 같이 선택합니다.
5. [gh-pages 업로드 화면](https://github.com/quokka-hunter/wedding-invitation/upload/gh-pages)에 파일과 폴더를 끌어다 놓고 **Commit changes**를 누릅니다. ZIP 자체나 압축을 푼 상위 폴더를 올리면 반영되지 않습니다. 다운로드 이름에 (1) 등이 붙었다면 `invitation.js`로 고쳐 주세요.
6. [배포 기록](https://github.com/quokka-hunter/wedding-invitation/actions)에서 성공을 확인한 후 청첩장을 새로 열어 보세요. 청첩장 주소가 같으면 QR은 그대로 쓸 수 있습니다.

편집기에서 입력하는 동안에는 접속한 기기에서만 변경됩니다. 자동 저장되지 않으므로 탭을 닫기 전에 파일을 받으세요. 편집기 주소를 아는 사람도 GitHub 쓰기 권한 없이는 배포본을 바꿀 수 없습니다.

## 자주 바꾸는 내용

| 항목 | 편집 방법 |
| --- | --- |
| 이름과 혼주 | 한글 이름은 성을 포함해 입력합니다. 영어 이름을 비우면 표지에 한글 이름이 표시됩니다. 부모님 성함을 모두 비우면 신랑·신부 이름만 표시됩니다. |
| 예식 날짜 | 날짜를 바꾸면 요일과 달력, D-day가 함께 바뀝니다. 한국 날짜 기준으로 당일에는 D-Day, 이후에는 함께한 날을 표시합니다. **캘린더에 추가**를 누르면 예식일 하루가 종일 일정으로 저장됩니다. |
| 사진 | 표지는 정사각형, 갤러리와 맺음 사진은 세로 2:3입니다. 인물이 잘리면 자르기 기준을 조절하세요. 사진을 누르면 전체 사진을 볼 수 있습니다. 최대 30장, 편집기에서 추가한 사진은 긴 변 1,800px 이하의 JPEG로 변환됩니다. |
| 연락처 | 비어 있는 번호는 표시하지 않습니다. 010-0000-0000은 예시 표시만 합니다. 실제 번호를 입력하면 전화와 문자 버튼이 나타납니다. |
| 마음 전하기 | 양가별로 관계를 선택하고 은행과 번호를 등록하세요. 첫 줄에 관계와 성함, 다음 줄에 은행과 번호를 표시합니다. 성함은 혼주·신랑·신부 정보에서 자동으로 가져오며 별도로 입력하면 그 값을 사용합니다. 성함을 지우면 다시 연동됩니다. 복사하면 공백과 하이픈을 뺀 계좌번호만 복사됩니다. 양쪽 모두 번호가 비어 있으면 영역 전체가 사라집니다. |
| 카카오톡 | 아래 설정을 마치면 카카오톡의 공유 대상 선택 화면이 열립니다. 설정 전에는 휴대폰 공유 메뉴에서 카카오톡을 선택하거나 청첩장 주소를 복사해 대화방에 붙여 넣으세요. |
| 주소 복사 · QR | 기존 청첩장 링크로 이동합니다. 주소 미리보기 이미지는 `photos/cover.jpg`이며 메신저에 이전 사진이 잠시 남을 수 있습니다. |

## 카카오톡 친구 선택창 바로 열기

1. [카카오디벨로퍼스](https://developers.kakao.com/console/app)에서 사용할 앱을 선택하거나 새로 만듭니다.
2. **앱 → 플랫폼 키 → JavaScript 키 → JavaScript SDK 도메인**에 `https://quokka-hunter.github.io`를 등록합니다.
3. **앱 → 제품 링크 관리 → 웹 도메인**에도 같은 주소를 등록하고 공유 링크에 허용합니다. 저장소 경로는 붙이지 않습니다.
4. 편집기의 **카카오톡 공유**에 앱의 **JavaScript 키**를 입력해 저장한 파일을 배포합니다. 공개될 값이므로 Admin 키, REST API 키, Client Secret은 넣지 마세요.
5. [배포된 청첩장](https://quokka-hunter.github.io/wedding-invitation/)에서 카카오톡 버튼을 확인합니다. 표지 사진, 두 사람의 이름, 날짜, 예식장, 청첩장 링크가 카드에 들어갑니다. 편집기 미리보기에서는 카카오 SDK를 불러오지 않습니다.

[카카오톡 공유 공식 가이드](https://developers.kakao.com/docs/ko/kakaotalk-share/js-link) · [앱과 도메인 설정](https://developers.kakao.com/docs/ko/tutorial/js-share)

## 공개 전에 확인할 점

- 공개 GitHub 저장소입니다. 사진, 전화번호, 계좌번호는 누구나 열람할 수 있고 수정 전 기록도 남을 수 있습니다. 당사자 동의를 받은 정보만 입력하세요.
- 편집기에서 사진을 삭제하면 청첩장 목록에서 빠집니다. 업로드할 파일에 포함되지 않은 기존 사진 파일은 저장소에 남으므로 필요하면 [사진 폴더](https://github.com/quokka-hunter/wedding-invitation/tree/gh-pages/photos)에서 직접 정리하세요.
- 예시 전화번호와 계좌는 편집기의 각 항목에서 한 번에 지울 수 있습니다. 하객에게는 상단의 **청첩장 열기** 링크나 QR만 전달하세요.

## 파일로 직접 고치기

- [설정 파일 편집](https://github.com/quokka-hunter/wedding-invitation/edit/gh-pages/invitation.js)에서 값을 바꿉니다. 날짜는 `YYYY-MM-DD`, 문장 안의 줄바꿈은 `\n`입니다.
- 양쪽의 `accounts`는 계좌 목록입니다. `relation`은 아버지, 어머니, 신랑, 신부 또는 직접 입력한 관계입니다. `holder`는 비워 두면 가족 정보와 연동됩니다. `bank`는 은행, `number`는 하이픈과 앞자리 0을 포함할 수 있는 문자열입니다.
- [photos 폴더](https://github.com/quokka-hunter/wedding-invitation/upload/gh-pages/photos)에 기존 이름 그대로 사진을 덮어쓰거나, 새 사진을 올리고 `photos` 배열에 파일명과 설명을 추가합니다. 파일명은 대소문자까지 일치해야 합니다. `cover`와 `ending`에는 배열에 있는 파일명을 적습니다. 사진마다 선택 사항인 `position`에 center, top, bottom, left, right 중 하나를 지정할 수 있습니다.
- 로컬 확인은 저장소 루트에서 `python -m http.server 8000`을 실행하고 [청첩장](http://localhost:8000/)이나 [편집기](http://localhost:8000/edit.html)를 엽니다. 정적 파일로 실행되며 카카오톡 직접 공유에만 웹용 JavaScript 키가 필요합니다.
- 저장소나 도메인을 옮기면 `index.html`의 공유 주소와 대표 이미지 URL, `edit.html`의 업로드 링크, QR 이미지 두 개를 새 주소에 맞게 교체합니다.
- 글꼴은 Cormorant Garamond, Bodoni Moda, Noto Serif CJK KR의 일부 글자를 포함합니다. [글꼴 라이선스](assets/OFL.txt)
