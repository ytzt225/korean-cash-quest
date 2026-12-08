# Korean Cash Quest

韩语答题「赚钱」闯关游戏 — Android App（WebView 单文件内核，离线可玩）。

答对得金币、连击加成、全对奖励；金币可在商店买道具、抽奖、开 VIP（演示）。
**金币是游戏内虚拟货币，不能提现、不能兑换现金或实物。**

## 玩法

- **闯关**：6 章 × 5 关 = 30 关，每关 10 题（韩→中 / 中→韩 / 听发音选义），答对得金币并 850ms 自动进下一题；答错扣 5 金币、进错题本；至少 6 题正确才解锁下一关，10/10 额外 +100 金币。
- **60 秒冲榜**：限时刷金币，答错扣 5 秒；每天前 3 局全额，之后半额（防刷）。
- **商店**：提示卡 30 / 跳题卡 60 / 时停卡 80 / 双倍卡 150 金币；VIP 演示免费开通，金币 ×2。
- **转盘**：100 金币一次，奖池 50–500 金币、提示卡 ×3、双倍卡 ×1。
- **每日任务**：3 条，按日期轮换，完成手动领金币。
- **错题本**：答错的词自动收录并计次数，可专项练习（每题 +15 金币），列表显示「错 N 次」。

## 商业化位（均为占位，需接 SDK）

- 首页 / 结果页 / 商店底部横幅广告位
- 激励视频位（看广告 +30 金币、任务双倍奖励）
- VIP 卖点：金币 ×2、去广告 —— 当前为「演示免费开通」，正式版接支付后改 ¥6 买断

## 工程结构

```
app/src/main/assets/index.html   # 单文件成品（build.py 生成，勿手改）
src/template.html / style.css / game.js
data/bank.json                   # 1476 条词汇（ko / zh / 例句）
tools/build_index.py             # 内联打包：CSS + JS + 词库 → index.html
app/src/main/java/com/koreancashquest/app/MainActivity.kt  # TTS 桥 + 语音识别桥
```

## 构建

```bash
python3 tools/build_index.py    # 生成 assets/index.html
gradle assembleDebug            # 或 Android Studio 打开本工程
```

产物：`app/build/outputs/apk/debug/app-debug.apk`（minSdk 23 / targetSdk 35）。

## 说明

- 语音：韩语朗读走系统 TTS（`AndroidTTS` 桥）；句子语音输入走系统识别（`AndroidSTT`，ko-KR），部分国产 ROM 无韩语识别服务时会提示改用键盘麦克风。
- 数据：金币、关卡星级、错题、任务全部存本机 localStorage，卸载即清空。
- 词库来源：延世韩国语 1–4 级同步词汇与 TOPIK 词表整理。
