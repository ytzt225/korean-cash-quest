# KOREAN STEP PRO — 手机云端编译版

## 你只需要安卓手机和浏览器

### 第一步：创建 GitHub 仓库
1. 打开 https://github.com 并登录或注册。
2. 点右上角 `+` → `New repository`。
3. Repository name 填 `KOREAN-STEP-PRO`。
4. 选择 `Public` 或 `Private` 均可，然后点 `Create repository`。

### 第二步：把工程文件上传到仓库
1. 下载并解压本 ZIP。
2. 进入刚创建的 GitHub 仓库页面。
3. 点 `Add file` → `Upload files`。
4. 在手机文件管理器中，进入解压后的 `KOREAN_STEP_PRO_GitHub_Build` 文件夹，选择里面的全部文件和文件夹上传。
   - 注意：要上传文件夹里面的内容，不要只上传 ZIP。
   - `.github` 是隐藏目录。如果手机文件管理器不显示隐藏文件，请开启“显示隐藏文件”；也可以在 GitHub 网页里先创建 `.github/workflows` 目录并上传 `build-apk.yml`。
5. 点 `Commit changes`。

### 第三步：等待云端自动编译
1. 在仓库页面打开 `Actions` 标签。
2. 选择 `Build KOREAN STEP PRO APK`。
3. 如果没有自动运行，点 `Run workflow` → `Run workflow`。
4. 等待任务变成绿色成功状态。

### 第四步：下载 APK
1. 打开成功的那次运行记录。
2. 滑到页面底部 `Artifacts`。
3. 点 `KOREAN-STEP-PRO-debug-apk` 下载。
4. 解压下载的 artifact ZIP，里面的 `app-debug.apk` 就是安装包。
5. 点 APK 安装。若系统拦截，进入设置允许当前浏览器或文件管理器“安装未知应用”。

## 重要说明
- GitHub Actions 的工作流使用 Gradle 8.9 + Java 17 编译 Android debug APK。
- 该 debug APK 使用 Android 调试签名，适合个人手机安装测试，不是 Google Play 发布包。
- APK 安装时如提示与已安装的同包名应用签名冲突，先卸载旧版本再安装。
- 本工程尚未在此环境实际执行云端编译；只有 GitHub Actions 成功后，才算真正生成 APK。
- 学习内容离线内置；语音播放依赖 Android WebView/设备可用的韩语语音。
