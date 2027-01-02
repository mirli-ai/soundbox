; Up to 0.11.1 the bundled Node was node.exe; it is mirli-node.exe now.
; An update doesn't run the old uninstaller, so the old copy would stay behind.
!macro NSIS_HOOK_POSTINSTALL
  Delete "$INSTDIR\node.exe"
!macroend
