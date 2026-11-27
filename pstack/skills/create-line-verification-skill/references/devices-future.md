# Future devices and setups: not supported in v1

v1 generates `verify-bot` only for **a real Android phone over USB with a Korean-language LINE UI, on Windows (verified) or macOS (unverified)**. When the environment check or device exploration finds only one of the setups below, the generator stops with `아직 지원 안 함` and names which one. It does not generate a partial skill.

| Setup | Why it is not supported yet | What it would take |
|---|---|---|
| Android emulator | LINE login on an emulator, Play Store availability and rendering were never tested. `check-env` reports `UNSUPPORTED` when only emulators are connected | Log in a test account on an emulator, repeat Phase 4, add an emulator branch to the templates |
| iOS (real or simulator) | adb cannot see it; mobile-mcp drives iOS through WebDriverAgent with different element ids and no LINE recipe | Repeat Phase 4 on iOS, write `line-ios.md`, add an iOS template set |
| LINE UI in a language other than Korean | Templates match Korean labels (`메시지 입력`, `전송`, `님의 프로필`, `키보드 버튼`) | Record labels per locale in `line-android.md` and put them in the spec |
| Linux host | No run; process control would need its own `proc.ts` | Add `os/linux/proc.ts` (close to darwin) and verify |
| Several phones at once | One phone, one webhook URL rule (README 2.3) | Not planned |

Detect iOS and simulators with `mobile_list_available_devices` (step 1), since `check-env` only sees adb devices. If both a supported Android phone and an unsupported device are connected, use the Android phone and note the other one.
