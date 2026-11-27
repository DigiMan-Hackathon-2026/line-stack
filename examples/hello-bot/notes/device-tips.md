# Device tips: LINE app on Android via mobile-mcp

Phase 4 수동 실기기 검증(2026-11-27)에서 얻은 조작 요령. Phase 5 `verify-hello-bot`과 Phase 7 검증 레시피의 재료.

## 환경

| 항목 | 값 |
|---|---|
| 기기 | Galaxy S25 (SM-S931N), Android 16, USB, id `R3KYB00KQJP` |
| 화면 | 1080×2340 (스크린샷은 923×2000으로 축소되어 보임, ×1.17로 환산) |
| LINE 패키지 | `jp.naver.line.android` |
| 애니메이션 | 3종 모두 0 |
| 잠금 | 검증할 때만 사람이 해제 |

## 실행 결과

| 단계 | 결과 | 걸린 시간 / 비고 |
|---|---|---|
| 1. LINE 실행 → 봇 대화방 | 통과 | `mobile_launch_app` 후 2.5초. 마지막에 보던 devtest 대화방(`ChatHistoryActivity`)으로 바로 열림. 팝업 없음 |
| 2. `hello` 입력·전송 | 통과 | 응답이 전송 후 약 4초 안에 화면에 나타남 (2초 대기 한 번으로 충분) |
| 3. 화면 ↔ 로그 대조 | 통과 | 화면 `Hello from bot! 2026-11-26T22:04:57.737Z` = 로그 `reply` |
| 4. 리치 메뉴 ping | 통과 | 탭 후 약 3초 안에 `pong 2026-11-26T22:05:54.667Z`. 로그에 postback `action=ping` |
| 5. 표 정리 | 통과 | 전체 1분 39초, 사람 개입 0회 |

증거: `artifacts/01-hello.png`, `artifacts/02-ping.png`, `logs/webhook.jsonl`

## 화면 요소 목록에서 잡히는 것

텍스트 메시지는 전부 텍스트로 잡힌다. 스크린샷 없이 요소 목록만으로 판정 가능.

| 대상 | 식별 방법 |
|---|---|
| 대화방 확인 | `id=jp.naver.line.android:id/header_title`, `text="devtest"` |
| 메시지 말풍선 | `id=...:id/chat_ui_message_text`, `text=<메시지>`. 봇 메시지는 같은 행에 `label="devtest님의 프로필"` 썸네일이 있음 |
| 입력창 | `EditText`, `label="메시지 입력"`, `id=...:id/chat_ui_message_edit` |
| 전송 버튼 | `id=...:id/chat_ui_send_button_image`. 입력창이 비면 `label="음성 메시지"`, 글자가 있으면 `label="전송"` |
| 키보드 ↔ 메뉴 전환 | 키보드 모드: `id=...:id/chat_ui_oa_show_bottombar_icon` (`label="키보드 버튼"`). 메뉴 모드: `id=...:id/chat_ui_oa_bottombar_keyboard_button` |
| 리치 메뉴 열기/닫기 | `id=...:id/chat_ui_oa_bottombar_promotion_menu_button` (안에 chatBarText `Menu`). 상태는 `..._menu_closed_icon` / `..._menu_opened_icon` |
| 채팅 모드 표시 | `id=...:id/header_oa_chat_status_bar`, `text="담당자가 응답합니다."` (채팅 기능이 켜진 상태. 웹훅 응답에는 영향 없었음) |

## 잡히지 않는 것: 리치 메뉴

- 리치 메뉴 전체가 `ImageView` 하나(`id=...:id/oa_richmenu_imageview`)로만 잡힌다. 영역별 요소, action `label`이 없다.
- 이 기기에서 위치: `at=0,1679 size=1080x364` (메뉴가 열린 상태, 키보드 닫힘).
- 좌표 탭이 필요하다. 영역 bounds(2500×843 기준)를 화면 좌표로 바꾸는 식:
  - `scale = imageview.width / richMenu.size.width` (= 1080/2500 = 0.432)
  - `x = imageview.x + (area.x + area.width/2) * scale`
  - `y = imageview.y + (area.y + area.height/2) * scale`
  - 이번에는 영역이 하나라 중앙 `(540, 1861)`을 탭했다.
- 리치 메뉴 정의는 LINE Bot MCP `get_rich_menu_list`로 가져온다. bounds를 하드코딩하지 않는다.

## 순서와 함정

1. 입력은 입력창을 탭 → `mobile_type_keys`(submit 없이) → `전송` 버튼 탭. 자동 대문자 변환은 일어나지 않았다 (`hello` 그대로).
2. postback의 `displayText`(`ping`)는 내 말풍선으로 화면에 나타나지만 웹훅에는 text 이벤트가 오지 않는다. 화면의 `ping` 말풍선을 "사용자가 입력한 text"로 오판하지 말 것.
3. 응답 구분: 봇 응답의 ISO 시각이 탭/전송 시각보다 나중인지로 이번 실행의 응답을 구분한다. 화면에는 이전 실행의 `Hello from bot!`이 여러 개 남아 있다. 가장 아래 말풍선만 보거나, 시각으로 거른다.
4. LINE은 메시지 속 날짜·숫자를 자동 링크(파란 밑줄)로 표시한다. 요소 목록의 `text`에는 영향이 없다.
5. `mobile_save_screenshot`은 저장 폴더를 만들지 않는다. `artifacts/`를 먼저 만든다.
6. 스크린샷은 봇 대화방 안에서만 찍는다 (본인 계정이라 대화 목록에 다른 대화가 보일 수 있음).

## Phase 5에 넘길 것

- Launch: 서버 → 터널 → `set-webhook` (터널 주소가 매번 바뀜). `set-webhook` 출력에 "Use webhook is OFF" 경고가 없어야 함.
- Doctor: 잠금 화면이면 실패가 아니라 "잠금 해제 요청"으로 멈춘다.
- Drive: 위 요소 id 기준. 리치 메뉴만 좌표 탭.
- Evidence: 스크린샷 + 로그 줄 + 기대값(시각 포함) 세 가지 일치.
