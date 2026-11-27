![line-stack 데모: 에이전트가 폰의 LINE 앱에서 봇 답장을 직접 확인하는 모습](docs/assets/demo.gif)

# line-stack

최근 pstack이라는 코딩 에이전트용 워크플로우 모음이 각광받은 적이 있습니다.
몇 가지 하네스 규칙으로 인해서 코드 결과물에 대한 안정성이 크게 올라서 주목 받았는데, 이 중 핵심 원칙 중 하나는 반드시 화면에서 직접 검증하도록 하는 절차였습니다.

저희 프로젝트는 접근성을 위해 LINE 전문 프로젝트로 기획하였기 때문에 pstack을 써서 이 철학을 적용하기 어려운 부분이 있었습니다.
따라서 LINE에서 저희 서비스를 직접 검증하는 skill을 만들어, line용 pstack을 만들었습니다.

pstack을 기본 골자로 하고, mobile mcp, line mcp, line skill을 활용하여 반드시 최종 단계에서는 직접 화면을 조작하여 검증을 마치도록 합니다.
직접 기능을 실행해보고, 스크린 샷을 찍고, 평가하는 단계로 이루어집니다.

> LINE 봇을 Claude Code로 개발할 때, 에이전트가 **진짜 폰의 LINE 앱 화면으로 직접 확인한 뒤에만** "완료"라고 말하게 만드는 플러그인입니다.

요리사에게 맛 검사 장비를 붙여 주는 것과 비슷합니다. 요리사(에이전트)는 평소처럼 코드를 짜고, 다 됐다고 말하기 전에 반드시 접시를 맛봅니다. 여기서 맛보는 일은 USB로 연결된 Android 폰의 LINE 앱에서 봇에게 말을 걸고, 화면에 뜬 답장과 서버 로그가 같은지 확인하는 것입니다.

**상태: 팀 파일럿 (0.1.0).** 팀 안에서 써 보며 다듬는 중입니다. 막히는 곳이 있으면 [이슈](#피드백)로 알려 주세요. 그 보고가 다음 수정의 재료가 됩니다.

> 비공식 프로젝트입니다. LY Corporation, Cursor(Anysphere)와 관계없고, LINE은 LY Corporation의 상표입니다. 자세한 내용은 [NOTICE.md](NOTICE.md)에 있습니다.

## 들어 있는 것

| 이름 | 하는 일 |
|---|---|
| `/line-stack:line-mode` | 평소 쓰는 명령. 봇 기능 추가, 웹훅 장애 진단, 새 봇 세팅을 플레이북 순서대로 진행하고, 실기기 증거(스크린샷 + 로그)를 붙여 완료를 보고합니다 |
| `/line-stack:create-line-verification-skill` | 봇 폴더에 `verify-bot` 스킬을 만듭니다. 내 PC, 내 폰, 내 봇에 맞춘 실기기 검증 절차입니다 |
| `/line-stack:setup-line-stack` | 처음 한 번. PC, 폰, `.env`, MCP 연결을 점검합니다 (읽기만 함) |
| `principle-line-*` | 에이전트가 지키는 LINE 원칙 9개 (서명 검증 먼저, reply token은 1회용, 비밀값 출력 금지 등) |
| `examples/hello-bot/` | 연습용 봇. `hello`, `help`, `menu`(퀵 리플라이 버튼), 리치 메뉴 `ping` |

[pstack](https://github.com/cursor/plugins/tree/main/pstack)(poteto-mode 등)을 포크한 것이라 원본 스킬도 `/line-stack:poteto-mode`처럼 그대로 들어 있습니다.

## 준비물

| 항목 | 조건 |
|---|---|
| PC | macOS 또는 Windows. **macOS는 아직 실기기 검증 전입니다** ([macOS 사용자께](#macos-사용자께)) |
| Android 폰 | USB 케이블로 PC에 연결. iPhone과 에뮬레이터는 아직 지원하지 않습니다 |
| LINE 계정 | 폰에 **테스트 전용 계정**으로 로그인. 친구가 내 봇뿐인 계정이어야 합니다. 개인 계정은 쓰지 마세요 (에이전트가 화면의 대화 목록을 읽습니다) |
| LINE 앱 언어 | **한국어**. 화면 라벨을 한국어로만 확인해서, 다른 언어면 검증이 "아직 지원 안 함"으로 멈춥니다 |
| LINE 채널 | **각자 하나씩** 만듭니다 (무료). 웹훅 주소가 채널당 하나라서 둘이 같은 채널로 동시에 검증하면 서로 덮어씁니다 |
| Claude Code | 최신 버전 |
| 도구 | Node.js 20.12 이상(22 권장), git, adb, cloudflared |

도구 설치:

```bash
# macOS
brew install node git cloudflared
brew install --cask android-platform-tools

# Windows (설치 후 터미널을 다시 여세요)
winget install OpenJS.NodeJS.LTS Git.Git Google.PlatformTools Cloudflare.cloudflared
```

## 설치

clone한 폴더를 그대로 플러그인으로 씁니다. 이렇게 하면 `git pull`만으로 업데이트됩니다.

```bash
git clone https://github.com/DigiMan-Hackathon-2026/line-stack.git ~/line-stack
claude plugin marketplace add ~/line-stack
claude plugin install line-stack@line-stack
```

- 원본 pstack(`pstack@cursor-plugins`)이 설치되어 있으면 끄세요. 같은 스킬이 두 번 보입니다: `claude plugin disable pstack@cursor-plugins`
- Claude Code를 다시 시작하고 `/line-stack:poteto-help`가 답하면 설치된 것입니다.

**업데이트**: `git -C ~/line-stack pull` 후 Claude Code 재시작.

## 처음 한 번: hello-bot을 내 폰에서 검증하기 (약 30~40분)

목표는 연습용 봇 `hello-bot`을 내 채널로 띄우고, 에이전트가 내 폰에서 `hello` 답장을 확인하게 하는 것입니다. 이 단계를 통과하면 그다음부터는 기능 요청만 하면 됩니다.

### 1. 폰 설정 (5분)

1. 개발자 옵션 켜기: 설정 → 휴대전화 정보 → 소프트웨어 정보 → **빌드번호**를 7번 탭 (Galaxy 기준)
2. 개발자 옵션에서:
   - **USB 디버깅** 켜기
   - **창 애니메이션 배율, 전환 애니메이션 배율, Animator 길이 배율**을 모두 "애니메이션 사용 안 함"
   - **충전 중 화면 켜짐 유지** 켜기
3. 화면 잠금을 "없음"으로 (테스트하는 동안만)
4. USB로 PC에 연결하고 폰에 뜨는 "USB 디버깅 허용"을 승인. `adb devices`에 기기가 `device`로 보이면 됩니다.

### 2. LINE 채널 만들기 (10분, 콘솔에서 직접)

1. [LINE Official Account Manager](https://manager.line.biz/)에서 테스트용 공식 계정을 만듭니다.
2. 그 계정의 설정 → Messaging API에서 **Messaging API를 사용**하고 프로바이더를 고릅니다.
3. [LINE Developers Console](https://developers.line.biz/console/) → 그 채널에서:
   - Basic settings 탭의 **Channel secret**
   - Messaging API 탭에서 발급한 **Channel access token (long-lived)**
4. Official Account Manager → 설정 → 응답 설정에서 **자동 응답 메시지와 인사 메시지는 끄고, Webhook은 켭니다**.
5. 폰의 테스트 계정으로 봇을 친구 추가합니다 (Messaging API 탭의 QR 코드).

웹훅 URL은 넣지 않아도 됩니다. 검증을 시작할 때마다 `verify-bot`이 터널 주소로 자동 등록합니다.

### 3. hello-bot을 내 폴더로 꺼내기

저장소 안에서 바로 쓰지 말고 밖으로 꺼냅니다. `verify-bot`은 PC마다 다르게 생성되어서, 저장소 안에서 만들면 다음 `git pull` 때 충돌합니다.

```bash
mkdir -p ~/line-bots/hello-bot
git -C ~/line-stack archive HEAD:examples/hello-bot | tar -x -C ~/line-bots/hello-bot
cd ~/line-bots/hello-bot
npm ci
cp .env.example .env
```

`.env`를 **편집기로 열어** 2단계의 두 값을 넣습니다. 터미널에 출력하거나 채팅에 붙여 넣지 마세요.

```
LINE_CHANNEL_SECRET=...
LINE_CHANNEL_ACCESS_TOKEN=...
```

리치 메뉴(`ping` 버튼)를 내 채널에 만듭니다: `npm run setup-richmenu`

### 4. 점검과 MCP 연결

`~/line-bots/hello-bot`에서 Claude Code를 열고 입력합니다.

```
/line-stack:setup-line-stack
```

빠진 것이 있으면 고치는 방법을 알려 줍니다. MCP 서버 두 개(mobile-mcp: 폰 조작, line-bot: LINE API)가 없으면 등록 명령을 알려 주는데, 등록한 뒤에는 **Claude Code를 다시 시작**해야 도구가 보입니다.

### 5. 내 환경용 verify-bot 만들기

hello-bot에 들어 있는 `verify-bot`은 만든 사람의 PC와 폰에 맞춰져 있어서 내 PC에서는 맞지 않습니다. 옆으로 옮기고 새로 만듭니다.

```bash
mv .claude/skills/verify-bot verify-bot.orig   # .claude/skills 밖으로 (안에 두면 스킬이 두 개로 잡힘)
```

Claude Code를 다시 시작한 뒤:

```
/line-stack:create-line-verification-skill
```

에이전트가 PC, 폰, 봇을 감지하고, 폰에서 봇 대화방을 직접 열어 측정한 다음 `verify-bot`을 만들고, 끝에 `hello` 하나를 실기기로 증명합니다. 폰 화면이 꺼지지 않게 두세요.

- `menu`(퀵 리플라이) 기능은 생성기가 아직 만들지 못합니다. `verify-bot.orig/features/menu.md`를 새 `verify-bot/features/`로 복사하고, `features/README.md`의 기능 목록에 한 줄 더하세요.
- 통과하면 `artifacts/<시각>-hello/`에 `screen.png`(폰 화면)와 `log-entry.json`(서버 로그)이 남습니다.

### 6. 기능 하나 시켜 보기

```
/line-stack:line-mode 봇에 time 명령 추가해줘. time을 보내면 지금 시각을 한국 시간으로 답해.
```

에이전트가 플레이북 단계를 작업 목록에 올리고, 테스트, 구현, 실기기 확인까지 마친 뒤 증거 폴더와 함께 보고하면 성공입니다.

## 평소에 쓰는 법

봇 폴더에서 `/line-stack:line-mode` 뒤에 하고 싶은 일을 적습니다.

| 하고 싶은 일 | 예시 | 에이전트가 고르는 플레이북 |
|---|---|---|
| 기능 추가 | `봇에 menu 명령 추가해줘. 퀵 리플라이 버튼으로` | 봇 기능 추가 |
| 답장이 안 옴, 서명 오류 | `봇이 답을 안 해. 원인 찾아서 고쳐줘` | 웹훅 장애 |
| 새 봇 만들기 | `빈 폴더에 새 LINE 봇 세팅해줘` | 새 봇 세팅 |

알아 두면 좋은 것:

- **"실기기 검증 미실행"**: 폰이 잠겼거나 빠져서 화면 확인을 못 했다는 뜻입니다. 이 말이 붙은 완료 보고는 아직 완료가 아닙니다.
- **증거**: 기능마다 `artifacts/<YYYYMMDD-HHMMSS>-<기능>/`에 남습니다 (시각은 UTC, 한국 시간보다 9시간 이르게 찍힘). git에는 들어가지 않습니다.
- **폰은 한 번에 한 작업만** 씁니다. 같은 폰과 채널로 Claude Code 세션 두 개가 동시에 검증하지 않게 하세요.
- 새 기능을 만들면 에이전트가 `verify-bot/features/`에 그 기능의 검증 방법 파일을 더합니다. 이 파일은 커밋해도 됩니다. `verify-bot`의 나머지(`SKILL.md`, `profile.md`, `scripts/`)는 손으로 고치지 않습니다.

## 문제 해결

| 증상 | 할 일 |
|---|---|
| Doctor가 exit 20 (`REGEN`) | 폰, LINE 앱 버전, OS, 봇 이름이 `verify-bot`을 만들 때와 다릅니다. `/line-stack:create-line-verification-skill`로 다시 만드세요 (손으로 기능 파일을 더했다면 옮겨 두었다가 다시 복사) |
| Doctor가 exit 10 (`HUMAN`) | 폰 잠금 해제, USB 디버깅 허용, 콘솔에서 "Use webhook" 켜기 중 하나가 필요합니다. 하고 나서 다시 실행 |
| `"Use webhook" is OFF` | LINE Developers Console → 채널 → Messaging API → Use webhook 켜기 |
| `adb devices`에 안 보이거나 `unauthorized` | 케이블 재연결 후 폰의 "USB 디버깅 허용" 승인. 충전 전용 케이블이면 데이터 케이블로 바꾸기 |
| "아직 지원 안 함" | LINE 앱 언어가 한국어가 아니거나, 에뮬레이터 또는 iPhone입니다 |
| 답장이 아예 안 옴 | `/line-stack:line-mode 봇이 답을 안 해`로 웹훅 장애 플레이북을 돌리세요 |
| 슬래시 명령이 안 보임 | `claude plugin list`에 `line-stack@line-stack`이 켜져 있는지 확인하고 Claude Code 재시작 |

## macOS 사용자께

macOS용 코드(프로세스 종료, `lsof`/`ps`, Homebrew 경로)는 작성하고 정적 점검까지 했지만 **아직 Mac에서 실제로 돌려 보지 않았습니다**. Mac에서 처음 쓰시는 분은 [macOS 첫 실행 이슈](../../issues/new?template=macos-first-run.yml)의 체크리스트대로 결과를 남겨 주세요. 그 결과로 미검증 표시를 뗍니다. 문제가 생기면 먼저 macOS 쪽을 의심하는 게 맞습니다.

Windows에서는 Git Bash를 씁니다. `cmd /c`가 들어간 명령은 `MSYS_NO_PATHCONV=1`을 앞에 붙이세요.

## 지켜 주세요

- **테스트 계정만** 씁니다. 에이전트는 화면에 보이는 대화를 읽습니다.
- **토큰과 secret은 `.env`에만** 둡니다. 채팅, 이슈, 스크린샷에 넣지 마세요. 새어 나갔으면 콘솔에서 바로 재발급하세요.
- LINE 이용약관은 서비스를 부당하게 조작하는 행위를 금지합니다. 공식 앱 화면만, 내 봇과 테스트 계정에만, 낮은 빈도로 씁니다.
- 푸시와 브로드캐스트는 쿼터를 씁니다. 에이전트는 reply를 먼저 쓰고, 브로드캐스트 전에는 멈춰서 묻습니다.

## 피드백

GitHub [Issues](../../issues/new/choose)에 템플릿이 있습니다.

| 템플릿 | 이럴 때 |
|---|---|
| 에이전트 실패 | 에이전트가 단계를 건너뛰었거나, 엉뚱한 플레이북을 골랐거나, 검증 없이 완료라고 했을 때 |
| 설치·환경 문제 | 설치, 점검, 폰 연결, MCP에서 막혔을 때 |
| macOS 첫 실행 | Mac에서 처음 끝까지 돌려 본 결과 |

**보낸 요청 문장, 멈춘 단계, 증거 폴더 이름**만 있어도 고칠 수 있습니다. 토큰, userId, 다른 대화가 보이는 스크린샷은 올리지 마세요.

## 더 보기

- [docs/PLAN.md](docs/PLAN.md): 설계와 진행 기록 (왜 이렇게 만들었는지)
- [UPSTREAM.md](UPSTREAM.md): 원본 pstack과의 관계, 고친 파일, 동기화 방법
- [NOTICE.md](NOTICE.md), [LICENSE](LICENSE): 출처와 라이선스
- [CHANGELOG.md](CHANGELOG.md): 버전별 변경
