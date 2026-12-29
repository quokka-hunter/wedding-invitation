# wedding-invitation

[청첩장 열기](https://quokka-hunter.github.io/wedding-invitation/) · [편집기 열기](https://quokka-hunter.github.io/wedding-invitation/edit.html) · [QR 이미지](https://quokka-hunter.github.io/wedding-invitation/assets/invitation-qr.png) · [인쇄용 SVG](https://quokka-hunter.github.io/wedding-invitation/assets/invitation-qr.svg)

**배포 브랜치는 [gh-pages](https://github.com/quokka-hunter/wedding-invitation/tree/gh-pages)입니다.** 여기에서 바꾼 내용이 사이트에 반영됩니다. `main`에는 초기 제작본이 있습니다.

`main`은 예시 사진과 예시 정보를 포함한 제작본입니다. 실제 편집은 하객에게 보이는 최신 내용을 불러오는 편집기에서 진행하세요.

## 디자인 보관

- 현재 디자인은 A안 v4입니다. 표지 봉투는 처음에 자동으로 열리며, 표지 사진 아래는 봉투에 가려집니다. 편집기에서는 열린 상태로 구도를 확인합니다.
- [1안 원본](https://github.com/quokka-hunter/wedding-invitation/tree/backup/design-1)은 이 변경 직전의 배포본입니다. 디자인만 되돌릴 때는 이 브랜치의 index.html, edit.html, assets/page.css, assets/page.js, assets/start.js, assets/editor.css를 기준으로 복원하세요. 이후 바뀐 공유 메타 태그와 편집 내용은 유지하고 표지 사진 구도는 정사각형에 맞추세요.
- 하객 화면에서 남은 날짜는 처음 보일 때 한 번 올라갑니다. 동작 줄이기를 설정한 기기에서는 봉투와 날짜가 최종 상태로 바로 표시됩니다.

## 편집기에서 바로 반영하기

[청첩장 편집기](https://quokka-hunter.github.io/wedding-invitation/edit.html)에서 글과 사진을 바꾼 다음 **반영하기**를 누르세요. 한 번에 한 커밋으로 저장하고 GitHub Pages가 배포합니다. 휴대폰에서는 **미리보기**를 누르면 하객 화면을 볼 수 있습니다.

### 처음 연결할 때

1. 편집기에서 **연결하기**를 누른 뒤 [GitHub에서 토큰 만들기](https://github.com/settings/personal-access-tokens/new?name=Wedding+Invitation&target_name=quokka-hunter&expires_in=30&contents=write)를 엽니다. 저장소 소유자 계정에 맞춘 링크입니다. 만료 기간은 30일로 미리 설정되어 있으며 변경할 수 있습니다.
2. **Repository access → Only select repositories**에서 **wedding-invitation** 한 곳만 고릅니다. **Contents → Read and write**를 확인하고 **Generate token**을 누릅니다. 기본으로 따라오는 Metadata 읽기 외에 다른 권한은 추가하지 않아도 됩니다.
3. 발급받은 값을 **편집기의 GitHub 연결 창**에만 붙여 넣으세요. 채팅이나 카카오 키 입력란에 넣지 마세요. 이미 편집한 상태에서 **반영하기**를 눌렀다면 **연결하고 반영하기**로 바로 저장할 수 있습니다.

토큰은 이 탭에서만 사용하며, 청첩장에 들어가거나 브라우저 로컬 저장소에 기록되지 않습니다. 지원하는 개인 기기에서 **비밀번호 관리자에 저장**을 선택하면 다음에 반영할 때 브라우저에서 불러올 수 있습니다. 같은 도메인의 다른 페이지에서도 사용할 수 있으니 공용 기기에서는 저장하지 마세요. **연결 해제**는 탭의 연결과 자동 불러오기를 끕니다. 저장한 값은 브라우저의 비밀번호 관리자에서 삭제하고 필요하면 [GitHub 설정](https://github.com/settings/personal-access-tokens)에서 토큰을 폐기하세요.

### 표지와 카카오톡 카드 바꾸기

1. **표지 사진 → 표지 사진 선택**에서 사진을 고릅니다. 세로 사진 틀 안에서 사진을 끌고 확대 슬라이더로 크기를 맞춥니다. 키보드 방향키로도 이동할 수 있습니다. **전체 보기**는 사진 전체를 흰 바탕에 맞추고, **꽉 채우기**는 사진으로 틀을 가득 채웁니다. 가로와 세로 중 여유 공간이 있는 방향으로 이동할 수 있습니다.
2. **카카오톡 공유 → 공유 사진 선택**에서 웨딩 사진을 고르거나 **공유 전용 사진 추가**로 따로 올립니다. 표지를 바꿔도 공유 사진과 구도는 유지됩니다. 갤러리에서 선택한 사진을 교체하거나 삭제하면 기존 원본을 공유 전용으로 보관합니다. 공유 전용 사진은 갤러리에 나오지 않으며 공개 저장소에 저장됩니다.
3. **공유 제목**과 **공유 내용**을 입력하고 위의 카드에서 확인합니다. 비워 둔 항목은 신랑·신부 이름, 예식 날짜와 장소로 자동 작성됩니다. 청첩장의 인사말과는 별개입니다.
4. **반영하기**를 누르면 선택한 영역이 1,200×600 이미지로 저장됩니다. 카카오톡 공유 버튼과 주소를 붙여 넣을 때의 미리보기에 같은 이미지와 문구를 적용합니다. 앱에서 일부가 잘릴 수 있으니 얼굴 주변에 여유를 두세요.
5. 배포가 끝나면 **주소 복사**를 다시 눌러 새 링크를 전달하세요. 공유 카드가 바뀔 때만 링크에 새 버전 번호가 붙습니다. 기존 청첩장 주소와 인쇄된 QR도 계속 유효합니다. 이미 보낸 메시지에는 이전 사진이 남을 수 있습니다.

### 저장과 배포 확인

- 상단에 **GitHub에 저장했습니다**가 뜨면 커밋과 푸시가 끝난 상태입니다. 탭을 닫아도 GitHub Pages 배포가 계속됩니다.
- **청첩장에 반영됐습니다**는 공개 사이트에 저장한 내용이 올라온 것을 편집기가 확인했다는 뜻입니다. 확인이 지연되면 [배포 기록](https://github.com/quokka-hunter/wedding-invitation/actions)에서 확인하세요. 청첩장 주소와 QR은 그대로 유지됩니다.
- 다른 사람이 먼저 수정한 경우 덮어쓰지 않습니다. 지금 탭을 열어 둔 채 새 탭에서 최신 편집기를 열어 변경 내용을 비교하세요. 아직 반영하지 않은 내용은 창을 닫으면 사라집니다.
- **웨딩 사진**에서 JPG, PNG, WebP 파일을 선택합니다. 여러 장을 처음 추가하면 예시 사진이 빠집니다. 사진별 **교체**로 한 장만 바꿀 수도 있습니다. **표지**와 **마지막**을 지정하고 ↑ ↓ 버튼으로 갤러리 순서를 정합니다.
- 편집기는 새로 추가한 사진과 구도가 달라진 공유 이미지만 업로드합니다. 공개할 내용에 예시 이름이나 예시 계좌가 남아 있지 않은지 확인하세요.

<details>
<summary>백업 및 수동 업로드</summary>

편집기 아래쪽의 **백업 및 수동 업로드 → 변경 파일 받기**를 누릅니다. ZIP을 풀어 `invitation.js`, `index.html`, `photos` 폴더를 함께 [gh-pages 업로드 화면](https://github.com/quokka-hunter/wedding-invitation/upload/gh-pages)에 올리고 **Commit changes**를 누릅니다. 파일 다운로드만으로는 사이트가 바뀌지 않습니다.

</details>

## 자주 바꾸는 내용

| 항목 | 편집 방법 |
| --- | --- |
| 이름과 혼주 | 한글 이름은 성을 포함해 입력합니다. 부모님 성함은 그대로 표시하고 ‘의 아들’, ‘의 딸’ 뒤에만 신랑·신부 이름에서 성 한 글자를 뺍니다. 복성 등으로 표기가 다르면 **혼주와 가족 관계 → 혼주 소개용 이름**에서 바꿀 수 있습니다. 부모님 성함을 모두 비우면 신랑·신부의 전체 이름을 표시합니다. 영어 이름을 비우면 표지에 한글 이름이 표시됩니다. |
| 예식 날짜 | 날짜를 바꾸면 요일과 달력, D-day가 함께 바뀝니다. 한국 날짜 기준으로 당일에는 D-Day, 이후에는 함께한 날을 표시합니다. **캘린더에 추가**를 누르면 예식일 하루가 종일 일정으로 저장됩니다. |
| 사진 | 갤러리는 한 줄에 3장씩 정사각형으로 표시합니다. 9장이 넘으면 **더 보기**로 나머지 사진을 펼칠 수 있습니다. 사진을 누르면 원래 비율로 크게 열리고, 좌우로 쓸어 넘기거나 화살표로 전체 사진을 볼 수 있습니다. 표지 구도와 맺음말 사진 위치는 각각 따로 정합니다. 최대 30장, 편집기에서 추가한 사진은 긴 변 1,800px 이하의 JPEG로 변환됩니다. |
| 연락처 | 비어 있는 번호는 표시하지 않습니다. 010-0000-0000은 예시 표시만 합니다. 실제 번호를 입력하면 전화와 문자 버튼이 나타납니다. |
| 마음 전하기 | 양가별로 관계를 선택하고 은행과 번호를 등록하세요. 첫 줄에 관계와 성함, 다음 줄에 은행과 번호를 표시합니다. 성함은 혼주·신랑·신부 정보에서 자동으로 가져오며 별도로 입력하면 그 값을 사용합니다. 성함을 지우면 다시 연동됩니다. 복사하면 공백과 하이픈을 뺀 계좌번호만 복사됩니다. 양쪽 모두 번호가 비어 있으면 영역 전체가 사라집니다. |
| 카카오톡 | JavaScript 키가 적용되어 있습니다. 아래 두 곳에 도메인을 등록하면 카카오톡 공유 대상 선택 화면을 열 수 있습니다. |
| 주소 복사 · QR | 공유 카드가 바뀌어도 QR은 유지됩니다. 주소 복사에는 최신 공유 카드가 연결됩니다. |

## 카카오톡 친구 선택창 바로 열기

1. [카카오디벨로퍼스](https://developers.kakao.com/console/app)에서 사용할 앱을 선택하거나 새로 만듭니다.
2. **앱 → 플랫폼 키 → JavaScript 키 → JavaScript SDK 도메인**에 `https://quokka-hunter.github.io`를 등록합니다.
3. **앱 → 제품 링크 관리 → 웹 도메인**에도 같은 주소를 등록하고 공유 링크에 허용합니다. 저장소 경로는 붙이지 않습니다.
4. 다른 앱으로 바꿀 경우 편집기의 **카카오톡 앱 설정**에 해당 앱의 **JavaScript 키**를 넣고 **반영하기**를 누르세요. 공개될 값이므로 Admin 키, REST API 키, Client Secret은 넣지 마세요.
5. [배포된 청첩장](https://quokka-hunter.github.io/wedding-invitation/)에서 카카오톡 버튼을 확인합니다. 공유용 사진, 제목, 내용과 청첩장 링크가 카드에 들어갑니다. 편집기 미리보기에서는 카카오 SDK를 불러오지 않습니다.

[카카오톡 공유 공식 가이드](https://developers.kakao.com/docs/ko/kakaotalk-share/js-link) · [앱과 도메인 설정](https://developers.kakao.com/docs/ko/tutorial/js-share)

## 공개 전에 확인할 점

- 공개 GitHub 저장소입니다. 사진, 전화번호, 계좌번호는 누구나 열람할 수 있고 수정 전 기록도 남을 수 있습니다. 당사자 동의를 받은 정보만 입력하세요.
- 편집기에서 삭제한 사진은 반영할 때 청첩장 목록에서 빠집니다. 편집기가 관리하는 사진 파일은 배포 브랜치의 최신 버전에서 제거되지만 Git 기록에 남습니다. 직접 올린 파일과 예시 파일은 [사진 폴더](https://github.com/quokka-hunter/wedding-invitation/tree/gh-pages/photos)에 남을 수 있습니다.
- 예시 전화번호와 계좌는 편집기의 각 항목에서 한 번에 지울 수 있습니다. 하객에게는 상단의 **청첩장 열기** 링크나 QR만 전달하세요.

## 파일로 직접 고치기

- [설정 파일 편집](https://github.com/quokka-hunter/wedding-invitation/edit/gh-pages/invitation.js)에서 값을 바꿉니다. 날짜는 `YYYY-MM-DD`, 문장 안의 줄바꿈은 `\n`입니다.
- 양쪽의 `accounts`는 계좌 목록입니다. `relation`은 아버지, 어머니, 신랑, 신부 또는 직접 입력한 관계입니다. `holder`는 비워 두면 가족 정보와 연동됩니다. `bank`는 은행, `number`는 하이픈과 앞자리 0을 포함할 수 있는 문자열입니다.
- [photos 폴더](https://github.com/quokka-hunter/wedding-invitation/upload/gh-pages/photos)에 기존 이름 그대로 사진을 덮어쓰거나, 새 사진을 올리고 `photos` 배열에 파일명과 설명을 추가합니다. 파일명은 대소문자까지 일치해야 합니다. `cover`와 `ending`에는 배열에 있는 파일명을 적습니다. 마지막 사진의 `position`에 center, top, bottom, left, right 중 하나를 지정할 수 있습니다. 표지와 공유 사진의 구도는 `coverCrop`과 `share.crop`에 저장됩니다. 공유 정보를 수정할 때는 편집기를 사용해야 링크 미리보기 이미지와 `index.html`의 공유 정보까지 함께 갱신됩니다.
- 로컬 확인은 저장소 루트에서 `python -m http.server 8000`을 실행하고 [청첩장](http://localhost:8000/)이나 [편집기](http://localhost:8000/edit.html)를 엽니다. 로컬에서는 미리보기와 백업만 지원합니다. GitHub 연결은 배포된 편집기에서 사용하세요.
- 저장소나 도메인을 옮기면 `index.html`의 공유 주소와 대표 이미지 URL, `edit.html`의 접근 허용 도메인과 업로드 링크, `assets/publish.js`와 `assets/publish-ui.js`의 저장소 경로, QR 이미지 두 개를 새 주소에 맞게 교체합니다.
- 글꼴은 Cormorant Garamond, Bodoni Moda, Noto Serif CJK KR의 일부 글자를 포함합니다. [글꼴 라이선스](assets/OFL.txt)
