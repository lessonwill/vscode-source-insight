# Source Insight 风格的 VS Code 布局 · Source Insight–style layout for VS Code

[中文](#中文) · [English](#english) · [快捷键 / Shortcuts](Shortcuts.md) · [安装说明 / Installation](installer/Installation.txt) · **[下载 Windows 安装包 / Download for Windows](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.3.3-r1/VSCode-SourceInsight-1.3.3-r1-Windows.zip)** · [版本与校验值 / Release & checksums](https://github.com/lessonwill/vscode-source-insight/releases/tag/v1.3.3-r1)

扩展菜单和命令使用英文，说明文档提供中英双语。浏览 C/C++ 工程时，左侧列出当前文件的符号，右侧显示工程文件，底部可以同时预览定义和逐级展开调用树。

The extension uses English menus and commands, with documentation in Chinese and English. Browse C/C++ projects in VS Code with file symbols on the left, project files on the right, and a definition preview and expandable call tree below the editor.

[![TrailMap 示例中的符号列表、工程文件、定义预览和调用树 / VS Code showing symbols, project files, a definition preview and the TrailMap call tree](docs/images/trailmap.jpg)](docs/images/trailmap.jpg)

**图中示例 · TrailMap** — 光标位于 `summarizeRoute` 调用处。左下角的 **Context** 预览函数定义，右下角的 **Relation** 展示四层调用关系。

**TrailMap example** — With the cursor on the call to `summarizeRoute`, **Context** previews its definition and **Relation** shows four levels of calls.

`summarizeRoute` → `totalAscent` → `climbBetween` → `positivePart`

## 中文

### 在 Windows 上安装

支持 Windows 10/11（x64、ARM64）和 VS Code 稳定版 1.151.0 及以上的 1.x 版本。安装程序使用当前用户的默认配置文件。

1. [下载 Windows ZIP](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.3.3-r1/VSCode-SourceInsight-1.3.3-r1-Windows.zip)，完整解压，保留 `files` 子目录。GitHub 自动生成的 **Source code** 压缩包用于从源码构建。
2. 保存工作，退出 VS Code，以普通用户身份双击 `Install.cmd`。
3. 用桌面的 **VS Code - Source Insight** 快捷方式打开工程文件夹，再打开一个 `.c` 或 `.cpp` 文件。已有窗口可在命令面板执行 `Developer: Reload Window`。

安装程序优先查找标准路径下的用户版，再检查系统版。若没有兼容版本，会从微软下载用户版，校验 SHA-256 和数字签名后安装或升级。系统版不会被升级。

布局扩展、主题和快捷键均已打包。已有兼容的 VS Code 时可离线安装布局。若缺少 Microsoft C/C++ 扩展，安装程序会尝试从 Marketplace 安装 `ms-vscode.cpptools`。跨文件跳转和调用分析需要可用的语言服务、正确的工程包含路径和已建立的索引。

使用自定义安装路径或其他配置文件时，可[单独下载 VSIX](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.3.3-r1/si-workbench.vsix)，在扩展菜单选择**Install from VSIX**，再将 [preferences.json](preferences.json) 中的配置合并到用户设置。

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

安装程序先将原有设置备份到 `%APPDATA%\Code\User\SI-Layout-Backups`，再合并 33 项外观设置。扩展提供 95 个按键组合，保留用户的 `keybindings.json`。用户快捷键和工作区设置可能优先生效。

在同一台电脑上用原用户双击 `Restore.cmd`，即可恢复首次安装前的布局设置。安装后手动改过的值会保留。若首次安装前没有布局扩展，恢复时会卸载本包安装的 1.3.3。已有扩展不会自动降级。VS Code、Microsoft C/C++ 和桌面快捷方式会保留。详见[安装与恢复说明](installer/Installation.txt)。

### 从源码构建

在 Windows 上安装 PowerShell 7 和 Node.js 20 或更新版本，在仓库根目录运行以下命令。

```powershell
node .\check.cjs
node .\hierarchy.test.cjs
pwsh -NoProfile -File .\pack.ps1
pwsh -NoProfile -File .\installer\make-kit.ps1
```

生成的 `si-workbench.vsix` 位于仓库根目录，Windows ZIP 位于 `release` 目录。已安装兼容 VS Code 时，可在解压后的目录中运行 `Install.cmd --self-test`，使用临时配置目录验证安装、重复安装和恢复。

### 开源许可

本项目采用 [MIT 许可证](LICENSE)，版权所有 © 2026 lessonwill。

本项目独立开发，与 Source Insight 官方无关联。安装包使用 Microsoft [jsonc-parser](https://github.com/microsoft/node-jsonc-parser) 3.3.1 保留设置文件中的注释。该组件的版权声明和许可条款见[第三方 MIT 许可证](third_party/jsonc-parser/LICENSE.md)。

## English

### Install on Windows

The installer supports Windows 10 and 11 on x64 and ARM64. It targets the current user's default profile in VS Code Stable 1.x, starting with version 1.151.0.

1. [Download the Windows ZIP](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.3.3-r1/VSCode-SourceInsight-1.3.3-r1-Windows.zip) and extract the entire archive, including the `files` folder. GitHub's **Source code** archives are for building from source.
2. Save your work, close VS Code and double-click `Install.cmd` as a standard user.
3. Launch **VS Code - Source Insight** from the desktop, open a project folder and select a `.c` or `.cpp` file. In an existing window, run `Developer: Reload Window` from the Command Palette.

The installer checks the standard user installation first, then the system installation. If neither is compatible, it downloads the user installer from Microsoft and verifies its SHA-256 hash and digital signature before installing or updating the user version. It leaves the system version unchanged.

The package includes the layout extension, theme and shortcuts. With a compatible VS Code installation, you can install the layout offline. If the Microsoft C/C++ extension is missing, the installer tries to install `ms-vscode.cpptools` from the Marketplace. Cross-file navigation and call analysis depend on a working language service, correct include paths and an up-to-date project index.

For a custom installation path or another profile, [download the VSIX](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.3.3-r1/si-workbench.vsix), choose **Install from VSIX** in the Extensions menu, then merge [preferences.json](preferences.json) into your user settings.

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

The installer backs up your settings to `%APPDATA%\Code\User\SI-Layout-Backups` before merging 33 appearance settings. The extension provides 95 key combinations and leaves your `keybindings.json` intact. User shortcuts and workspace settings can take precedence.

Double-click `Restore.cmd` on the same computer under the same user account to restore the layout settings from before the first installation. It preserves values you changed afterward. If the layout extension was absent before the first installation, the script removes the bundled version 1.3.3. It does not downgrade a previously installed extension. VS Code, Microsoft C/C++ and the desktop shortcut remain in place. See the [installer notes](installer/Installation.txt).

### Build from source

On Windows, install PowerShell 7 and Node.js 20 or later. Run these commands from the repository root.

```powershell
node .\check.cjs
node .\hierarchy.test.cjs
pwsh -NoProfile -File .\pack.ps1
pwsh -NoProfile -File .\installer\make-kit.ps1
```

The build writes `si-workbench.vsix` to the repository root and the Windows ZIP to `release`. If a compatible VS Code version is installed, extract the ZIP and run `Install.cmd --self-test` from the extracted folder. The test uses a temporary profile to check installation, reinstallation and restoration.

### License

This project is distributed under the [MIT License](LICENSE). Copyright © 2026 lessonwill.

This independent project is unaffiliated with Source Insight. The installer uses Microsoft's [jsonc-parser](https://github.com/microsoft/node-jsonc-parser) 3.3.1 to preserve comments in settings files. See the component's [MIT license and copyright notice](third_party/jsonc-parser/LICENSE.md).
