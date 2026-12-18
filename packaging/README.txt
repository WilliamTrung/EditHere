================================================================================
ENGLISH — EditHere user guide (see version.txt in this folder for build version)
================================================================================

Windows installer: exit any running copy from the tray, then run the installer. Default location is %LOCALAPPDATA%\Programs\EditHere (per-user, no admin). The installer adds Start menu and uninstall entries and optional login startup, PATH, and a desktop shortcut.

Windows portable: exit the tray copy, extract the ZIP completely, run EditHere.exe, and keep DLLs, platforms, imageformats, and licenses beside the executable.

Mac: open the DMG and drag EditHere.app to Applications. Grant Screen Recording for captures and Accessibility for element picking when prompted. CLI: EditHere.app/Contents/MacOS/edithere-cli.

Diagnostics: Settings → Diagnostic logs → Export diagnostic log. Logs stay on disk, rotate automatically, and exclude screenshot or annotation bodies.

Onboarding: shown on first manual launch; reopen from the title-bar ? or Settings → User guide.

Settings: tray icon → Settings; configure shortcuts, appearance (system/light/dark), startup behavior, and defaults. Settings live under the user AppData/config path (see Settings UI).

Capture: default global shortcut Alt+Shift+2 (Option+Shift+2 on Mac); Alt+Shift+1 opens an empty annotation window. Smart block selection, marquee, Esc to cancel.

Scrolling capture: choose a scrollable region, long-capture toolbar, manual or auto scroll; optional ultra-long mode (see Settings → Scrolling capture).

Annotate: numbered notes, moves, Explode mode, fullscreen, undo/redo, save .edithere projects.

AI & CLI: edithere-cli supports status, open, capture, annotate, export. Install the companion skill into your AI tool’s skills directory (see AGENT-CLI.md). Finish and return to AI submits feedback for the current round only.

Export: feedback JSON uses annotationSpace=result; optional embedded original image; schemas under schema/.

License: see LICENSE and LICENSING.md. Non-commercial use is free with required notices; commercial use needs a separate license. Third-party notices: THIRD-PARTY-NOTICES.md.

================================================================================
TIẾNG VIỆT — Hướng dẫn EditHere (phiên bản trong version.txt cùng thư mục)
================================================================================

Cài đặt Windows: thoát bản đang chạy khỏi khay hệ thống, chạy trình cài. Mặc định %LOCALAPPDATA%\Programs\EditHere (chỉ tài khoản hiện tại). Trình cài thêm menu Start, gỡ cài, tùy chọn khởi động cùng đăng nhập, PATH và lối tắt màn hình.

Bản portable Windows: thoát khay, giải nén đủ, chạy EditHere.exe; giữ DLL, platforms, imageformats và licenses cạnh file thực thi.

Mac: mở DMG, kéo EditHere.app vào Applications. Cấp quyền Ghi màn hình và Trợ năng khi được hỏi. CLI: EditHere.app/Contents/MacOS/edithere-cli.

Chẩn đoán: Cài đặt → Nhật ký chẩn đoán → Xuất nhật ký. Chỉ lưu trên máy, tự luân phiên, không chứa ảnh chụp hay nội dung chú thích.

Hướng dẫn lần đầu: hiện khi khởi chạy thủ công; mở lại qua ? trên thanh tiêu đề hoặc Cài đặt → Hướng dẫn sử dụng.

Cài đặt: biểu tượng khay → Cài đặt; phím tắt, giao diện (theo hệ thống/sáng/tối), khởi động và hành vi mặc định.

Chụp màn hình: Alt+Shift+2 (Option+Shift+2 trên Mac); Alt+Shift+1 mở cửa sổ chú thích trống. Chọn khối thông minh, kéo khung, Esc hủy.

Chụp cuộn: chọn vùng cuộn, thanh công cụ chụp dài, cuộn tay hoặc tự động; chế độ siêu dài trong Cài đặt → Chụp cuộn.

Chú thích: số thứ tự, di chuyển, chế độ Explode, toàn màn hình, hoàn tác/làm lại, lưu .edithere.

AI & CLI: edithere-cli có status, open, capture, annotate, export. Cài skill kèm theo vào thư mục skill của công cụ AI (xem AGENT-CLI.md). Hoàn tất và trả về AI chỉ gửi phản hồi vòng hiện tại.

Xuất: JSON phản hồi dùng annotationSpace=result; có thể nhúng ảnh gốc; schema trong schema/.

Giấy phép: LICENSE và LICENSING.md. Dùng phi thương mại miễn phí kèm thông báo bắt buộc; thương mại cần giấy phép riêng. Bên thứ ba: THIRD-PARTY-NOTICES.md.