#define QingyanExe "Qingyan.exe"
[Setup]
AppId=QingyanVoiceInput
AppName=轻言
AppVersion=0.1.0
DefaultDirName={localappdata}\Programs\Qingyan
DisableDirPage=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayIcon={app}\Qingyan.exe
SetupIconFile=..\design\qingyan.ico
OutputDir=..\release
OutputBaseFilename=Qingyan-0.1.0-windows-x64-Setup
Compression=lzma2/normal
SolidCompression=yes
WizardStyle=modern
[Languages]
Name: "zh"; MessagesFile: "ChineseSimplified.isl"
[Files]
Source: "..\dist\Qingyan\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"
[Icons]
Name: "{userprograms}\轻言"; Filename: "{app}\Qingyan.exe"
Name: "{userdesktop}\轻言"; Filename: "{app}\Qingyan.exe"; Tasks: desktopicon
#include "startup.iss"
[Run]
Filename: "{app}\Qingyan.exe"; Description: "启动轻言"; Flags: nowait postinstall skipifsilent
