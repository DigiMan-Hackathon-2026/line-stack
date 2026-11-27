# Changelog

line-stack 자체의 버전입니다. 원본 pstack 버전(`pstack/plugin.json`의 `0.15.48`)과는 따로 셉니다.

## 0.1.0 (2026-11-27) — 팀 파일럿

처음 팀에 공유하는 버전입니다.

- `line-mode`: poteto-mode 위에 LINE 플레이북 3개(새 봇 세팅, 봇 기능 추가, 웹훅 장애), LINE 원칙 9개, Messaging API·웹훅 레퍼런스를 얹은 모드
- `create-line-verification-skill`: 이 PC, 이 폰, 이 봇 전용 `verify-bot`을 생성. 응답은 "이번에 보낸 말풍선 바로 밑의 봇 말풍선"으로 판정
- `setup-line-stack`: 첫 실행 점검과 MCP 연결 안내
- `examples/hello-bot`: `hello`, `help`, `menu`(퀵 리플라이), 리치 메뉴 `ping`
- 검증된 환경: Windows 10 + Galaxy S25 + LINE 26.19.0 (한국어 UI). macOS는 정적 점검만 함
