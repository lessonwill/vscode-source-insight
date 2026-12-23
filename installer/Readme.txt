VS Code · Source Insight Layout 1.3.3
Windows 10 / 11 · x64 / ARM64
中文说明在前，英文说明在后。English instructions follow the Chinese section.

中文
====

安装
1. 将 ZIP 完整解压到本地文件夹，保留 files 子目录。保存工作并退出 VS Code。
2. 以普通用户身份双击 Install.cmd。安装完成后会显示 Done。
3. 用桌面的 VS Code - Source Insight 打开工程文件夹，再打开 .c 或 .cpp 文件。
   如果原有窗口仍在运行，按 Ctrl+Shift+P，执行 Developer: Reload Window。
4. 要恢复完整布局，在编辑器中按 Ctrl+Shift+F1，或运行 Source Insight: Show Layout。

界面与快捷键
• 扩展菜单和命令使用英文。VS Code 主菜单沿用本机显示语言。
• 安装包包含 Source Insight Classic 主题、33 项外观设置和 95 个按键组合。完整列表见 快捷键.md。
• 左侧 Symbols 列出文件内符号，右侧 Project 显示工程文件，底部 Context 预览定义。
• 在 Relation 中选择 Callers 查看谁调用了当前函数，选择 Callees 查看它调用了谁，选择 References 查看引用。
• 点 + 逐级展开，点函数名跳到定义，点 Call Site 查看调用语句。跳转后点 Unpin 可恢复跟随光标。
• 星号表示按引用位置或源码推断的结果，可能不完整。索引完成后可点 ↻ 刷新。
• Ctrl+/ 查找引用，Ctrl+= 跳到定义，Alt+, 后退，Alt+. 前进。

安装范围与网络
• 需要 VS Code 稳定版 1.x，最低版本为 1.151.0。优先检查标准路径的用户版，再检查系统版。
• 未找到兼容版本时，安装程序从微软下载稳定用户版，校验 SHA-256 和微软数字签名后安装或升级。系统版保持不变。
• 已有兼容的 VS Code 时，可以离线安装布局、主题和快捷键，无需另装 Node.js。
• 缺少 Microsoft C/C++ 时，会尝试从 Marketplace 安装 ms-vscode.cpptools。下载失败会显示 WARNING，联网后重新运行 Install.cmd 即可补装。
• 使用当前用户的默认配置文件。自定义安装路径、便携版和 Insiders 需要手动安装。其他配置文件、工作区设置和用户快捷键可能优先生效。
• 安装程序仅合并界面设置，同名项使用安装包的值，保留 keybindings.json。若启用 Settings Sync，设置可能同步到其他设备。
• 安装包不含工程、编译器、SDK、SSH 地址或账号。跨文件跳转和调用分析取决于语言服务、工程包含路径和索引状态。各工作区分别记录面板宽度。

备份、恢复与手动安装
• 原设置备份在 %APPDATA%\Code\User\SI-Layout-Backups。备份可能含私人配置，请勿分享。
• 在同一台电脑上用同一用户双击 Restore.cmd，恢复首次安装前的布局设置。安装后手动改过的值会保留。
• 若首次安装前没有本扩展，恢复时会卸载本包安装的 1.3.3。已有扩展不会自动降级。VS Code、Microsoft C/C++ 和桌面快捷方式会保留。
• 如果出现设置文件语法错误，请修正 settings.json 后重试。安装程序不会更改 Windows 或 VS Code 的安全策略。
• 手动安装时，在 Extensions 菜单选择 Install from VSIX，指定 files\si-workbench.vsix。然后将 files\preferences.json 中的设置合并到用户设置。

第三方组件
Microsoft jsonc-parser 3.3.1 使用 MIT 许可证，详见 files\jsonc\LICENSE.md。


English
-------

Installation
1. Extract the entire ZIP to a local folder, keeping the files subfolder. Save your work and close VS Code.
2. Double-click Install.cmd as a standard user. The installer displays Done when it finishes.
3. Open VS Code - Source Insight from the desktop. Open a project folder and then a .c or .cpp file.
   In an existing window, press Ctrl+Shift+P and run Developer: Reload Window.
4. To restore all four panels, press Ctrl+Shift+F1 in the editor or run Source Insight: Show Layout.

Interface and shortcuts
• The extension uses English menus and commands. VS Code keeps its own display language.
• The package includes the Source Insight Classic theme, 33 appearance settings and 95 shortcuts. See 快捷键.md for the full bilingual list.
• Symbols on the left lists symbols in the current file. Project on the right shows project files. Context below the editor previews definitions.
• In Relation, choose Callers to see who calls a function, Callees to see what it calls, or References to list its uses.
• Click + to expand a level, a function name to open its definition, or Call Site to jump to the call. Click Unpin after navigating to follow the cursor again.
• An asterisk marks results inferred from references or source text. They may be incomplete. Click ↻ after indexing to refresh.
• Ctrl+/ finds references, Ctrl+= opens the definition, Alt+, goes back and Alt+. goes forward.

Installation scope and network access
• Requires VS Code Stable 1.x, version 1.151.0 or later. The installer checks the standard user installation first, then the system installation.
• If neither is compatible, it downloads the stable user installer from Microsoft and verifies the SHA-256 hash and Microsoft signature before installing or upgrading. The system installation stays unchanged.
• With a compatible VS Code installation, you can install the layout, theme and shortcuts offline. No separate Node.js installation is required.
• If Microsoft C/C++ is missing, the installer tries to install ms-vscode.cpptools from the Marketplace. If you see a download WARNING, reconnect and run Install.cmd again.
• The installer targets the current user's default profile. For custom paths, portable editions and Insiders, install manually. Other profiles, workspace settings and user shortcuts may take precedence.
• Only appearance settings are merged. Bundled values replace matching settings. The installer leaves keybindings.json intact. Settings Sync may copy these settings to other devices.
• The package contains no projects, compilers, SDKs, SSH addresses or accounts. Cross-file navigation and call analysis depend on the language service, include paths and indexing. Each workspace remembers its panel widths.

Backup, recovery and manual installation
• Backups are stored in %APPDATA%\Code\User\SI-Layout-Backups. They may contain private settings. Keep them local.
• Double-click Restore.cmd on the same computer under the same user account to restore the layout settings from before the first installation. Values you changed afterward are preserved.
• If the layout extension was absent before the first installation, the script removes the bundled version 1.3.3. It does not downgrade an existing extension. VS Code, Microsoft C/C++ and the desktop shortcut remain in place.
• If settings.json contains syntax errors, correct them and try again. The installer leaves Windows and VS Code security policies unchanged.
• To install manually, choose Install from VSIX in the Extensions menu and select files\si-workbench.vsix. Then merge files\preferences.json into your user settings.

Third-party component
Microsoft jsonc-parser 3.3.1 is distributed under the MIT license. See files\jsonc\LICENSE.md.
