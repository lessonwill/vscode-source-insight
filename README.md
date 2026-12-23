# VS Code · Source Insight 风格布局

为习惯 Source Insight 的 C/C++ 开发者提供 VS Code 代码浏览界面。左侧查看文件内符号，右侧浏览工程，底部预览定义和逐级展开调用关系。项目独立开发，与 Source Insight 官方无关联。

**[下载 Windows 一键安装包](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.3.2/VSCode-SourceInsight-1.3.2-Windows.zip)**　·　[查看版本和校验值](https://github.com/lessonwill/vscode-source-insight/releases/tag/v1.3.2)　·　[完整快捷键表](快捷键.md)

## 在 Windows 上安装

1. 下载上面的 Windows ZIP，完整解压并保留 `files` 子目录。GitHub 自动生成的 Source code 压缩包用于构建。
2. 保存工作，退出 VS Code，以普通用户身份双击 `Install.cmd`。
3. 用桌面的 **VS Code - Source Insight** 快捷方式打开工程文件夹，再打开一个源文件。已有窗口可执行 `Developer: Reload Window`。

支持 Windows 10/11 的稳定版 VS Code 1.151.0 及以上的 1.x 版本，面向默认配置文件。安装程序优先使用标准路径的用户版，然后检查系统版。如缺少兼容版本，会从微软下载用户版并校验哈希和数字签名。缺少 Microsoft C/C++ 时，会尝试从扩展市场安装 `ms-vscode.cpptools`。

本地布局扩展、主题和按键已打包。已有兼容 VS Code 时可以离线安装布局。跨文件分析还需要相应语言服务和有效的工程配置。自定义安装路径或其他配置文件可[单独下载 VSIX](https://github.com/lessonwill/vscode-source-insight/releases/download/v1.3.2/si-workbench.vsix)，在扩展菜单选择“从 VSIX 安装”，然后合并 [preferences.json](preferences.json)。

## 浏览代码

| 操作 | 快捷键 |
| --- | --- |
| 跳到定义、查找引用 | `Ctrl+=`、`Ctrl+/` |
| 后退、前进 | `Alt+,`、`Alt+.` |
| 文件符号、工程符号 | `Alt+L`、`F7` |
| 跳到行、高亮单词 | `F5`、`F8` |
| 恢复四个面板 | `Ctrl+Shift+F1` |

**查找引用** 会带入当前符号。按 Enter 可在工程中执行区分大小写的整词搜索，双击结果跳到源码。语言服务返回的引用可直接选中跳转。文本搜索可能包含注释、同名符号和非活动分支。

**Relation** 支持上级调用、下级调用和引用。在树中点加号逐级展开，点函数名跳到定义，点“调用点”跳到调用语句。跳转时树会固定，点“取消固定”可恢复跟随光标。星号表示根据引用或本文件源码推断的关系，可能不完整。

## 备份与恢复

安装程序会把原有用户设置备份到 `%APPDATA%\Code\User\SI-Layout-Backups`，仅合并 33 项外观设置。95 个按键组合由扩展提供，不写入用户的 `keybindings.json`。已有用户键位和项目设置可能优先生效。

双击 `Restore.cmd` 恢复原来的布局设置。安装后另行修改的值会保留。若之前没有安装本扩展，恢复时会卸载本包安装的 1.3.2。已有扩展不会自动降级，VS Code、C/C++ 扩展和桌面快捷方式会保留。详见[使用说明](installer/Readme.txt)。

## 从源码构建

在 Windows 上使用 PowerShell 7 和 Node.js 20 或更新版本，在仓库根目录运行以下命令。

```powershell
node .\check.cjs
node .\hierarchy.test.cjs
pwsh -NoProfile -File .\pack.ps1
pwsh -NoProfile -File .\installer\make-kit.ps1
```

生成的 `si-workbench.vsix` 在根目录，Windows ZIP 位于 `release` 目录。可在解压后运行 `Install.cmd --self-test`，使用临时配置目录验证安装、重复安装和恢复。此测试需要已安装兼容的 VS Code。

打包程序包含 Microsoft [jsonc-parser](https://github.com/microsoft/node-jsonc-parser) 3.3.1 的运行时文件，用来保留设置中的注释。参见 [MIT 许可](third_party/jsonc-parser/LICENSE.md)。
