VS Code  •  Source Insight 布局 1.3.2
Windows 10 / 11  ·  x64 和 ARM64  ·  当前用户

安装
1. 将 ZIP 完整解压到本地文件夹，保留 files 子目录。建议先保存工作并退出 VS Code。
2. 使用普通用户双击 Install.cmd。安装成功会显示 Done。
3. 打开桌面的 VS Code - Source Insight，打开项目文件夹和 .c 或 .cpp 文件。
   如果安装时已有窗口打开，请用 Ctrl+Shift+P 执行 Developer: Reload Window。
   在编辑区按 Ctrl+Shift+F1 可恢复完整布局，也可以搜索 Source Insight: Show Layout。

包含内容
• Source Insight Classic 主题、33 项外观设置、95 个按键组合、左侧符号和右侧工程列表。
• 底部 Context 定义预览、Relation 上下级调用树及引用列表。
• Ctrl+/ 查找引用，Ctrl+= 跳到定义，Alt+, 和 Alt+. 后退及前进。
• 点树上的 + 逐级展开。点函数名看定义，点“调用点”看调用语句。点“取消固定”恢复跟随光标。
• 快捷键.md 中有全部按键。带星号的节点是按引用或源码推断的结果。

安装范围和网络
• 优先使用标准路径的 VS Code 稳定用户版，其次使用兼容的系统版。需要 1.151.0 或更高的 1.x 版本。
• 未找到兼容版本时会从微软下载稳定用户版，核验 SHA-256 和微软签名后进行安装或升级。不会升级系统版。
• 本地布局扩展、主题和键位已随包提供，不另外安装 Node.js。若缺少微软 C/C++ 扩展，会尝试从 Marketplace 安装 ms-vscode.cpptools。
• 已有兼容 VS Code 时，网络不可用仍可完成布局安装。C/C++ 扩展无法下载时会显示 WARNING。联网后再运行一次即可补装。
• 面向默认配置文件。其他配置文件、项目级设置和自定义快捷键可能优先。自定义安装路径、便携版、Insiders 不在自动识别范围内。
• 不含工程、编译器、SDK、SSH 地址或账号。跨文件跳转和调用分析取决于目标机语言服务、工程包含路径和索引状态。窗口宽度由各工作区记忆。
• 仅合并默认用户的界面设置，同名配置取本包值。已有的 keybindings.json 不改动。若目标机开启设置同步，相关设置可能随 VS Code 同步。

恢复
• 在同一台电脑、同一用户下双击 Restore.cmd。恢复首次安装前的界面设置，保留此后改成其他值的设置。不卸载 VS Code 和微软 C/C++。
• 首次安装前若没有本布局扩展，恢复时卸载本包安装的 1.3.2。原来已有的旧版扩展升级后不会自动降级。桌面快捷方式保留。
• 备份保存在 %APPDATA%\Code\User\SI-Layout-Backups，仅存在目标电脑上。包含该电脑之前的设置，请勿对外分享该目录。
• 如出现设置文件语法错误，修正 VS Code 的 settings.json 后重新运行。安装包不更改 Windows 或 VS Code 的安全策略。
• 手动安装扩展可在扩展面板选择“从 VSIX 安装”，指定 files\si-workbench.vsix。随后将 files\preferences.json 的设置合并到用户设置。

第三方组件
Microsoft jsonc-parser 3.3.1（MIT），许可证见 files\jsonc\LICENSE.md。
