# korean-cash-quest

Korean language learning game — Android app (KOREAN STEP PRO, 延世韩国语同步).

---

# KOREAN STEP PRO — Android project

This is an Android Studio project wrapper for the offline KOREAN STEP PRO learning app.

## Build an installable APK
1. Install Android Studio (stable) and Android SDK Platform 35.
2. Extract this ZIP.
3. In Android Studio choose **Open** and select the `KOREAN_STEP_PRO_Android` folder.
4. Wait for Gradle sync. If prompted, install the Android Gradle Plugin / SDK components.
5. Choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
6. Android Studio will show the APK location, usually `app/build/outputs/apk/debug/app-debug.apk`.
7. Transfer that APK to your Android phone and install it. You may need to allow installation from that file manager.

## Notes
- The app content is bundled in `app/src/main/assets/index.html`; no network is required for the lessons and practice.
- Progress is stored locally on the device using browser storage.
- Listening practice uses Android WebView speech synthesis if a Korean voice is installed; otherwise use the displayed listening script as text practice.
- This project has not been compiled or signed in this environment. The APK must be built on a machine with Android Studio / Android SDK.

## v3.2 更新（默写本 / 语法造句 / 语音输入）
- 默写本两种模式统一：答对绿色「全对」并 700ms 自动跳到下一词；答错不允许过关，必须写对才前进，同一词连错 3 次给出首字与字数提示。
- 每个单词记录写错次数（本地保存），题目下方与单词页显示「这个词错过 N 次」；默写本顶部「错词榜」按次数排序，可「只练错词」或清空记录。
- 语法页每条语法都带「✍️ 造句练习」：输入句子后本地批改，检查是否用上该语法、助词收音是否配对（은/는、을/를、와/과、으로/로、이에요/예요）、结尾形态与空格，逐条指出错在哪、正确形态是什么，并给出改写句。
- 造句支持 🎤「说韩语」语音输入（Android 系统语音识别 ko-KR，需麦克风权限）；无系统识别服务时提示改用键盘麦克风。
- 批改限于语法形态/助词/结尾/空格，不判语义自然度，地道表达以例句为准。
