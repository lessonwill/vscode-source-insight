# VS Code · Source Insight 与仿 SecureCRT 终端 / Source Insight & SecureCRT-style terminal

[中文](#中文) · [English](#english) · [快捷键 / Shortcuts](Shortcuts.md) · [安装说明 / Installation](installer/Installation.txt) · **[下载 Windows 安装包 / Download for Windows](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.4.0/VSCode-SourceInsight-1.4.0-Windows.zip)** · [版本与校验值 / Release & checksums](https://github.com/lessonwill/vscode-source-insight/releases/tag/v1.4.0)

从英文欢迎页选择代码编辑器或独立终端。扩展菜单和命令使用英文，说明文档提供中英双语。浏览 C/C++ 工程时，左侧列出当前文件的符号，右侧显示工程文件，底部可以同时预览定义和逐级展开调用树。

Choose a code editor or a separate terminal from the English welcome page. The extension uses English menus and commands, with documentation in Chinese and English. Browse C/C++ projects in VS Code with file symbols on the left, project files on the right, and a definition preview and expandable call tree below the editor.

## 界面预览 · Screenshots

### 欢迎页 · Welcome

[![英文欢迎页，可选 Source Insight 和 SecureCRT 模式 / English welcome screen with Source Insight and SecureCRT mode choices](docs/images/welcome.jpg)](docs/images/welcome.jpg)

点击 **Open Code Editor** 浏览代码，或点击 **Open Terminal** 打开独立终端。按 `Ctrl+Alt+F12` 可再次选择模式。

Choose **Open Code Editor** to browse code or **Open Terminal** to open a separate terminal window. Press `Ctrl+Alt+F12` to switch modes.

### 仿 SecureCRT 终端 · SecureCRT-style terminal

[![Nexus Terminal 的最近连接、收藏、连接分组与串口和 SSH 标签页 / Nexus Terminal showing Recent, Favorites, connection groups, and serial and SSH tabs](docs/images/nexus-terminal.jpg)](docs/images/nexus-terminal.jpg)

左侧的 **Recent** 和 **Favorites** 方便重新打开连接，**Connectivity Hub** 按组列出已保存的配置。图中的设备名称和终端输出均为离线演示数据，首次安装时连接列表为空。

Reopen connections from **Recent** or **Favorites**, or browse saved profiles by group in **Connectivity Hub**. The device names and terminal output are simulated for this offline demo. A fresh installation starts with an empty connection list.

### 代码浏览 · Source Insight

[![TrailMap 示例中的符号列表、工程文件、定义预览和调用树 / VS Code showing symbols, project files, a definition preview and the TrailMap call tree](docs/images/trailmap.jpg)](docs/images/trailmap.jpg)

**图中示例 · TrailMap** — 光标位于 `summarizeRoute` 调用处。左下角的 **Context** 预览函数定义，右下角的 **Relation** 展示四层调用关系。

**TrailMap example** — With the cursor on the call to `summarizeRoute`, **Context** previews its definition and **Relation** shows four levels of calls.

`summarizeRoute` → `totalAscent` → `climbBetween` → `positivePart`

## 中文

### 在 Windows 上安装

支持 Windows 10/11（x64、ARM64）和 VS Code 稳定版 1.151.0 及以上的 1.x 版本。安装程序使用当前用户的默认配置文件。

1. [下载 Windows ZIP](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.4.0/VSCode-SourceInsight-1.4.0-Windows.zip)，完整解压，保留 `files` 子目录。GitHub 自动生成的 **Source code** 压缩包用于从源码构建。
2. 保存工作，退出 VS Code，以普通用户身份双击 `Install.cmd`。
3. 双击桌面的 **VS Code - Welcome**。选择 **Open Code Editor** 进入 Source Insight 布局，或选 **Open Terminal** 打开独立的 Nexus Terminal 窗口。也可用 **VS Code - Source Insight** 和 **VS Code - Terminal** 直达。

默认选中 **Always show Welcome**。选择 **Remember my choice** 后再打开模式，可记住下次启动时的选择。用 `Ctrl+Alt+F12` 或状态栏 **Switch Mode** 重新选择。普通启动恢复项目或文件时也会显示选择页。同一次运行中继续打开项目或文件时可直接编辑。

### 配置终端

首次安装需要联网从 Marketplace 获取 [Nexus Terminal](https://marketplace.visualstudio.com/items?itemName=sentriflow.vscode-nexterminal)。若下载失败，在终端专用窗口安装该扩展后重新加载，或联网重跑 `Install.cmd`。仿 SecureCRT 模式由 Nexus 提供，安装包不含 SecureCRT 软件。

在 **Connectivity Hub** 添加自己的 SSH、Telnet 或串口配置。**Recent** 自动去重并显示最近使用的 10 个已保存连接。点 **Favorites** 的 `+` 或右键添加收藏。清空最近记录会保留收藏和连接。两份列表依赖 Nexus 2.8 的存储格式与终端标题，同名配置或扩展升级可能影响识别。

**隐私**　终端使用独立目录 `%LOCALAPPDATA%\VSCode-NexusTerminal`。首次安装从空白模板开始。安装包不含服务器、账号、密钥、跳板、历史或收藏，重复安装保留已有终端设置。请勿分享本地数据和备份。

安装程序优先查找标准路径下的用户版，再检查系统版。若没有兼容版本，会从微软下载用户版，校验 SHA-256 和数字签名后安装或升级。系统版不会被升级。

布局扩展、主题和快捷键均已打包。已有兼容的 VS Code 时可离线安装布局。若缺少 Microsoft C/C++ 扩展，安装程序会尝试从 Marketplace 安装 `ms-vscode.cpptools`。跨文件跳转和调用分析需要可用的语言服务、正确的工程包含路径和已建立的索引。

使用自定义安装路径或其他配置文件时，可[单独下载代码布局 VSIX](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.4.0/si-workbench.vsix)，在扩展菜单选择**Install from VSIX**，再将 [preferences.json](preferences.json) 中的配置合并到用户设置。

### 浏览代码

在代码编辑器中使用以下快捷键。调试时，功能键沿用 VS Code 的调试行为。

| 操作 | 快捷键 |
| --- | --- |
| 跳到定义 | `Ctrl+=` |
| 查找引用 | `Ctrl+/` 或 `Ctrl+小键盘除号` |
| 查看调用关系 | `Ctrl+Alt+C` |
| 后退 / 前进 | `Alt+,` / `Alt+.` |
| 搜索当前文件符号 / 工程符号 | `Alt+L` / `F7` |
| 跳到行 / 高亮单词 | `F5` / `F8` |
| 恢复四个面板 | `Ctrl+Shift+F1` |

[查看全部 95 个按键组合](Shortcuts.md)

**查找引用**　按 `Ctrl+/` 会自动带入选中的文本或光标下的符号。可直接选择语言服务返回的引用跳转，也可按 Enter 在工程内执行区分大小写的整词搜索，双击结果打开源码。文本搜索也可能匹配注释、同名符号和未启用的条件编译分支。

**逐级查看调用关系**　在 **Relation** 中选 **Callers** 查看谁调用了当前函数，选 **Callees** 查看它调用了谁，或选 **References** 查看使用位置。点击 `+` 展开下一层，点击函数名跳到定义，点击 **Call Site** 跳到调用语句。跳转后调用树会固定，点击 **Unpin** 即可恢复跟随光标。带 `*` 的关系由引用位置或当前文件源码推断，可能不完整。

### 备份与恢复

安装程序先将原有设置备份到 `%APPDATA%\Code\User\SI-Layout-Backups`，再合并 34 项布局及启动设置。扩展提供 95 个按键组合，保留用户的 `keybindings.json`。用户快捷键和工作区设置可能优先生效。

在同一台电脑上用原用户双击 `Restore.cmd`，即可恢复首次安装前的布局设置。安装后手动改过的值会保留。若首次安装前没有布局扩展，恢复时会卸载本包安装的 1.4.0。已有扩展不会自动降级。默认窗口新增的模式选择扩展在版本未变时也会卸载。独立终端和数据、启动偏好、VS Code、C/C++ 和快捷方式会保留。详见[安装与恢复说明](installer/Installation.txt)。

### 从源码构建

在 Windows 上安装 PowerShell 7 和 Node.js 20 或更新版本，在仓库根目录运行以下命令。

```powershell
node .\check.cjs
node .\hierarchy.test.cjs
node .\addons\vscode-mode-picker\test.cjs
node .\addons\nexus-quick-access\test.cjs
pwsh -NoProfile -File .\pack.ps1
pwsh -NoProfile -File .\installer\make-kit.ps1
```

生成的四个 VSIX 位于仓库根目录，Windows ZIP 位于 `release` 目录。已安装兼容 VS Code 时，可在解压后的目录中运行 `Install.cmd --self-test`，使用临时配置目录验证安装、重复安装和恢复。

### 开源许可

本项目采用 [MIT 许可证](LICENSE)，版权所有 © 2026 lessonwill。

本项目独立开发，与 Source Insight 官方无关联。安装包使用 Microsoft [jsonc-parser](https://github.com/microsoft/node-jsonc-parser) 3.3.1 保留设置文件中的注释。该组件的版权声明和许可条款见[第三方 MIT 许可证](third_party/jsonc-parser/LICENSE.md)。

## English

### Install on Windows

The installer supports Windows 10 and 11 on x64 and ARM64. It targets the current user's default profile in VS Code Stable 1.x, starting with version 1.151.0.

1. [Download the Windows ZIP](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.4.0/VSCode-SourceInsight-1.4.0-Windows.zip) and extract the entire archive, including the `files` folder. GitHub's **Source code** archives are for building from source.
2. Save your work, close VS Code and double-click `Install.cmd` as a standard user.
3. Launch **VS Code - Welcome**. Use **Open Code Editor** for Source Insight or **Open Terminal** for a separate Nexus Terminal window. **VS Code - Source Insight** and **VS Code - Terminal** are direct desktop shortcuts.

**Always show Welcome** is the default. Select **Remember my choice** before opening a mode to use it on the next launch. Press `Ctrl+Alt+F12` or click **Switch Mode** in the status bar to choose again. The picker also appears on startup with restored files or a project. Existing editors stay open.

### Set up the terminal

The first terminal setup needs internet access to install [Nexus Terminal](https://marketplace.visualstudio.com/items?itemName=sentriflow.vscode-nexterminal) from the Marketplace. If the download fails, install the extension in the terminal window and reload it, or rerun `Install.cmd` online. Nexus provides the SecureCRT-style interface. SecureCRT itself is not bundled.

Add your own SSH, Telnet or serial profiles in **Connectivity Hub**. **Recent** lists up to 10 distinct saved connections, most recent first. Use `+` in **Favorites** or the context menu to add a favorite. Clearing Recent keeps favorites and profiles. Both lists rely on Nexus 2.8 storage and terminal titles. Duplicate names or updates can affect matching.

**Privacy**　The terminal uses a separate `%LOCALAPPDATA%\VSCode-NexusTerminal` directory. New installations start with a clean template. The package includes no servers, accounts, keys, jump hosts, history or favorites. Reinstalling preserves existing terminal settings. Keep your data and backups private.

The installer checks the standard user installation first, then the system installation. If neither is compatible, it downloads the user installer from Microsoft and verifies its SHA-256 hash and digital signature before installing or updating the user version. It leaves the system version unchanged.

The package includes the layout extension, theme and shortcuts. With a compatible VS Code installation, you can install the layout offline. If the Microsoft C/C++ extension is missing, the installer tries to install `ms-vscode.cpptools` from the Marketplace. Cross-file navigation and call analysis depend on a working language service, correct include paths and an up-to-date project index.

For a custom installation path or another profile, [download the editor-only VSIX](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.4.0/si-workbench.vsix), choose **Install from VSIX** in the Extensions menu, then merge [preferences.json](preferences.json) into your user settings.

### Navigate code

Use these shortcuts with the editor focused. During debugging, the function keys retain their VS Code debugging actions.

| Action | Shortcut |
| --- | --- |
| Go to definition | `Ctrl+=` |
| Find references | `Ctrl+/` or `Ctrl+Numpad Divide` |
| Show call hierarchy | `Ctrl+Alt+C` |
| Go back / forward | `Alt+,` / `Alt+.` |
| Search file symbols / project symbols | `Alt+L` / `F7` |
| Go to line / highlight word | `F5` / `F8` |
| Restore all four panels | `Ctrl+Shift+F1` |

[All 95 key combinations](Shortcuts.md)

**Find references** — Press `Ctrl+/` to search for the selection or the symbol under the cursor. Select a reference from the language service to jump straight to it. Alternatively, press Enter for a case-sensitive, whole-word search across the project and double-click a match to open the source. Text matches can include comments, unrelated symbols with the same name and inactive preprocessor branches.

**Explore the call tree** — In **Relation**, choose **Callers**, **Callees** or **References**. Click `+` to expand a level, a function name to open its definition, or **Call Site** to jump to the call site. Jumping pins the tree. Click **Unpin** to follow the cursor again. An asterisk (`*`) marks a relationship inferred from references or the current file. These results may be incomplete.

### Back up and restore

The installer backs up your settings to `%APPDATA%\Code\User\SI-Layout-Backups` before merging 34 layout and startup settings. The extension provides 95 key combinations and leaves your `keybindings.json` intact. User shortcuts and workspace settings can take precedence.

Double-click `Restore.cmd` on the same computer under the same user account to restore the layout settings from before the first installation. It preserves values you changed afterward. If the layout extension was absent before the first installation, the script removes the bundled version 1.4.0. It does not downgrade a previously installed extension. Restore also removes a newly installed default picker of the bundled version. The separate terminal, its data, startup preference, VS Code, C/C++ and shortcuts remain. See the [installer notes](installer/Installation.txt).

### Build from source

On Windows, install PowerShell 7 and Node.js 20 or later. Run these commands from the repository root.

```powershell
node .\check.cjs
node .\hierarchy.test.cjs
pwsh -NoProfile -File .\pack.ps1
pwsh -NoProfile -File .\installer\make-kit.ps1
```

The build writes four VSIX files to the repository root and the Windows ZIP to `release`. If a compatible VS Code version is installed, extract the ZIP and run `Install.cmd --self-test` from the extracted folder. The test uses a temporary profile to check installation, reinstallation and restoration.

### License

This project is distributed under the [MIT License](LICENSE). Copyright © 2026 lessonwill.

This independent project is unaffiliated with Source Insight. The installer uses Microsoft's [jsonc-parser](https://github.com/microsoft/node-jsonc-parser) 3.3.1 to preserve comments in settings files. See the component's [MIT license and copyright notice](third_party/jsonc-parser/LICENSE.md).
