; Include from the per-user Inno Setup script. Define QingyanExe before inclusion.
[Tasks]
Name: "startup"; Description: "登录 Windows 后自动启动轻言并隐藏到托盘"; GroupDescription: "启动选项"

[InstallDelete]
Type: files; Name: "{userstartup}\Qingyan.lnk"; Check: not WizardIsTaskSelected('startup')

[Icons]
Name: "{userstartup}\Qingyan"; Filename: "{app}\{#QingyanExe}"; Parameters: "--start-minimized"; WorkingDir: "{app}"; Tasks: startup
