/* Team build only: English/Vietnamese UI layer. Upstream sources stay in Chinese. */
(() => {
  'use strict';
  const DICT = {
  "点箭头": {en:"Click arrow", vi:"Bấm mũi tên"},
  " · 滚轮切换": {en:" · scroll to switch", vi:" · cuộn để chuyển"},
  " 个已批注页面将反馈给 AI；其余页面只保留名称索引。": {en:" annotated pages go to AI; other pages keep name index only.", vi:" trang có ghi chú gửi cho AI; các trang khác chỉ giữ chỉ mục tên."},
  " 个组件": {en:" components", vi:" thành phần"},
  " 个组件 · ": {en:" components · ", vi:" thành phần · "},
  " 个页面": {en:" pages", vi:" trang"},
  " 个页面 · ": {en:" pages · ", vi:" trang · "},
  " 个页面 · 第 ": {en:" pages · Page ", vi:" trang · Trang "},
  " 个页面已加入组图": {en:" pages added to the set", vi:" trang đã thêm vào bộ"},
  " 处截图文字（仅作为数据）": {en:" screenshot text fields (data only)", vi:" vùng chữ ảnh chụp (chỉ dữ liệu)"},
  " 条意见 · ": {en:" notes · ", vi:" ghi chú · "},
  " 次位移 · ": {en:" moves · ", vi:" lần di chuyển · "},
  " 组图": {en:" Page set", vi:" Bộ trang"},
  "组图": {en:"Page set", vi:"Bộ trang"},
  " 页 · ": {en:" p. · ", vi:" tr. · "},
  " 页有批注": {en:" pages with notes", vi:" trang có ghi chú"},
  " 页：": {en:" p.: ", vi:" tr.: "},
  "+ / − 或 Ctrl / ⌘ + 滚轮": {en:"+ / − or Ctrl / ⌘ + scroll", vi:"+ / − hoặc Ctrl / ⌘ + cuộn"},
  ",[图片编码已折叠]": {en:",[image data collapsed]", vi:",[mã ảnh đã thu gọn]"},
  "0 或 Ctrl / ⌘ + 0": {en:"0 or Ctrl / ⌘ + 0", vi:"0 hoặc Ctrl / ⌘ + 0"},
  "Ctrl / ⌘ + Enter 保存": {en:"Ctrl / ⌘ + Enter to save", vi:"Ctrl / ⌘ + Enter để lưu"},
  "Ctrl / ⌘ + 点击": {en:"Ctrl / ⌘ + click", vi:"Ctrl / ⌘ + nhấp"},
  "EditHere · 视觉工作台": {en:"EditHere · Visual workspace", vi:"EditHere · Bàn làm việc trực quan"},
  "EditHere 无边界工作台：图片批注、组件布局与视频时间点批注，在你的设备上完成。": {en:"EditHere borderless workspace: image notes, layout, and video timestamps — all on your device.", vi:"EditHere không giới hạn: ghi chú ảnh, bố cục và mốc video — hoàn toàn trên thiết bị của bạn."},
  "JSON 与项目操作": {en:"JSON and project actions", vi:"JSON và thao tác dự án"},
  "JSON 仅记录原图尺寸和校验值；AI 需已持有相同原图。恢复编辑时须同时选择原图。": {en:"JSON stores image size and checksums; AI must have the same originals. Re-open with matching images.", vi:"JSON chỉ lưu kích thước và mã kiểm tra; AI cần cùng ảnh gốc. Mở lại phải chọn đúng ảnh gốc."},
  "JSON 内容已复制，不携带原图信息": {en:"JSON copied without embedded images", vi:"Đã sao chép JSON, không kèm ảnh gốc"},
  "JSON 内容已复制，包含原图": {en:"JSON copied with embedded images", vi:"Đã sao chép JSON, kèm ảnh gốc"},
  "JSON 文本已复制，包含完整原图": {en:"JSON text copied with full originals", vi:"Đã sao chép JSON kèm ảnh gốc đầy đủ"},
  "JSON 文本已复制，默认不携带原图信息；请同时提供相同原图": {en:"JSON copied (no images by default); provide the same originals separately.", vi:"Đã sao chép JSON (mặc định không ảnh); hãy gửi kèm cùng ảnh gốc."},
  "上一页": {en:"Previous page", vi:"Trang trước"},
  "上一页 ([)": {en:"Previous page ([)", vi:"Trang trước (["},
  "上移": {en:"Move up", vi:"Lên trên"},
  "上移页面": {en:"Move page up", vi:"Chuyển trang lên"},
  "下一页": {en:"Next page", vi:"Trang sau"},
  "下一页 (])": {en:"Next page (])", vi:"Trang sau (])"},
  "下移": {en:"Move down", vi:"Xuống dưới"},
  "下移页面": {en:"Move page down", vi:"Chuyển trang xuống"},
  "下载 ZIP 包含 JSON 与配套原图。复制 JSON 后还需同时交付引用的图片；重新导入时可选择 ZIP，或同时选择 JSON 和配套图片。": {en:"ZIP download includes JSON and originals. After copying JSON, deliver referenced images too; re-import via ZIP or JSON plus images.", vi:"ZIP gồm JSON và ảnh gốc. Sau khi sao chép JSON, gửi kèm ảnh được tham chiếu; nhập lại bằng ZIP hoặc JSON cùng ảnh."},
  "不携带原图信息": {en:"Without embedded images", vi:"Không kèm ảnh gốc"},
  "不绑定到某一页": {en:"Not tied to one page", vi:"Không gắn một trang"},
  "不绑定到某一页 · 适用于整个组图": {en:"Not tied to one page · applies to the whole set", vi:"Không gắn một trang · cho cả bộ"},
  "不针对某一页的整体要求，例如统一配色、导航位置、整体节奏……": {en:"Whole-set requirements (not one page), e.g. colors, nav placement, rhythm…", vi:"Yêu cầu cả bộ (không một trang), ví dụ màu, vị trí menu, nhịp tổng thể…"},
  "从图片到 Agent 修改的四个步骤": {en:"Four steps: image to Agent edits", vi:"Bốn bước từ ảnh đến chỉnh sửa Agent"},
  "从组图中删除「": {en:"Remove “", vi:"Xóa “"},
  "位移切片缺少原始范围": {en:"Move slice missing original bounds", vi:"Lát di chuyển thiếu vùng gốc"},
  "位移切片超出原始范围": {en:"Move slice exceeds original bounds", vi:"Lát di chuyển vượt vùng gốc"},
  "位移原始切片数量无效": {en:"Invalid move source slice count", vi:"Số lát nguồn di chuyển không hợp lệ"},
  "位移原始切片重复": {en:"Duplicate move source slices", vi:"Lát nguồn di chuyển trùng lặp"},
  "位移意见": {en:"Move note", vi:"Ghi chú di chuyển"},
  "位移意见与组件布局不一致": {en:"Move notes do not match layout", vi:"Ghi chú di chuyển không khớp bố cục"},
  "位移意见缺少布局或目标区域": {en:"Move note missing layout or target", vi:"Ghi chú di chuyển thiếu bố cục hoặc vùng đích"},
  "位置与尺寸": {en:"Position and size", vi:"Vị trí và kích thước"},
  "位置变化，点击可写下想法...": {en:"Position changed — click to add a note…", vi:"Vị trí đổi — nhấp để ghi ý…"},
  "你想怎么改。": {en:"How should this change?", vi:"Bạn muốn đổi thế nào?"},
  "使用帮助": {en:"Help", vi:"Trợ giúp"},
  "使用教程": {en:"Tutorial", vi:"Hướng dẫn"},
  "使用当前保存方式": {en:"Use current save action", vi:"Dùng thao tác lưu hiện tại"},
  "使用缩小、缩放百分比、放大和适应画布按钮，控制画布显示": {en:"Use zoom out, percent, zoom in, and fit to control the canvas.", vi:"Dùng thu nhỏ, phầ trăm, phóng to và vừa khung để điều khiển khung vẽ."},
  "保存 JSON 文件": {en:"Save JSON file", vi:"Lưu tệp JSON"},
  "保存 JSON 文件 (Ctrl / ⌘ + S)": {en:"Save JSON file (Ctrl / ⌘ + S)", vi:"Lưu tệp JSON (Ctrl / ⌘ + S)"},
  "保存批注": {en:"Save note", vi:"Lưu ghi chú"},
  "保存批注图": {en:"Save note image", vi:"Lưu ảnh ghi chú"},
  "保存整组意见": {en:"Save set-wide note", vi:"Lưu ý kiến cả bộ"},
  "保存文字": {en:"Save text", vi:"Lưu chữ"},
  "保存项目": {en:"Save project", vi:"Lưu dự án"},
  "保存项目：包含原图、批注和布局": {en:"Save project: images, notes, layout", vi:"Lưu dự án: ảnh, ghi chú, bố cục"},
  "保留素材与布局，下次继续编辑": {en:"Keep assets and layout for next edit", vi:"Giữ tài liệu và bố cục để chỉnh tiếp"},
  "修改意见": {en:"Feedback", vi:"Ý kiến chỉnh sửa"},
  "修改意见 · ": {en:"Feedback · ", vi:"Ý kiến chỉnh sửa · "},
  "修改意见面板": {en:"Feedback panel", vi:"Bảng phản hồi"},
  "修改截图文字": {en:"Edit screenshot text", vi:"Sửa chữ trên ảnh chụp"},
  "全局意见": {en:"Global note", vi:"Ghi chú toàn cục"},
  "全局意见不能包含截图识别文字": {en:"Global notes cannot include OCR text", vi:"Ghi chú toàn cục không được chứa chữ OCR"},
  "全局意见不能包含移动": {en:"Global notes cannot include moves", vi:"Ghi chú toàn cục không được chứa di chuyển"},
  "全部复位": {en:"Reset all", vi:"Đặt lại tất cả"},
  "八向自由拉伸 · Shift 等比 · Ctrl / ⌘ 多选": {en:"Eight-way resize · Shift uniform · Ctrl / ⌘ multi-select", vi:"Kéo 8 hướng · Shift giữ tỷ lệ · Ctrl / ⌘ chọn nhiều"},
  "关联源视频": {en:"Link source video", vi:"Liên kết video nguồn"},
  "关闭": {en:"Close", vi:"Đóng"},
  "关闭 JSON 查看": {en:"Close JSON viewer", vi:"Đóng trình xem JSON"},
  "关闭帮助": {en:"Close help", vi:"Đóng trợ giúp"},
  "关闭截图文字": {en:"Close screenshot text", vi:"Đóng chữ ảnh chụp"},
  "关闭批注": {en:"Close note", vi:"Đóng ghi chú"},
  "关闭整组意见": {en:"Close set-wide note", vi:"Đóng ý kiến cả bộ"},
  "关闭页面管理": {en:"Close page manager", vi:"Đóng quản lý trang"},
  "内容区域": {en:"Content area", vi:"Vùng nội dung"},
  "写下修改意见": {en:"Write feedback", vi:"Viết ý kiến chỉnh sửa"},
  "切换明暗主题": {en:"Toggle light/dark theme", vi:"Chuyển sáng/tối"},
  "切换浅色主题": {en:"Light theme", vi:"Giao diện sáng"},
  "切换深色主题": {en:"Dark theme", vi:"Giao diện tối"},
  "切片批注回调格式不正确": {en:"Invalid slice note callback format", vi:"Định dạng callback ghi chú lát không đúng"},
  "切片批注格式不正确": {en:"Invalid slice note format", vi:"Định dạng ghi chú lát không đúng"},
  "删除": {en:"Delete", vi:"Xóa"},
  "删除截图文字": {en:"Delete screenshot text", vi:"Xóa chữ ảnh chụp"},
  "删除批注": {en:"Delete note", vi:"Xóa ghi chú"},
  "删除批注 / 取消": {en:"Delete note / Cancel", vi:"Xóa ghi chú / Hủy"},
  "删除这条整组意见？": {en:"Delete this set-wide note?", vi:"Xóa ý kiến cả bộ này?"},
  "删除页面": {en:"Delete page", vi:"Xóa trang"},
  "剪贴板不可用。请按 Ctrl+C / ⌘C 复制选中的完整 JSON": {en:"Clipboard unavailable. Press Ctrl+C / ⌘C to copy the full JSON.", vi:"Không dùng được bảng nhớ. Nhấn Ctrl+C / ⌘C để sao chép toàn bộ JSON."},
  "加页": {en:"Add page", vi:"Thêm trang"},
  "区域过于复杂，请减少手动切分": {en:"Region too complex — simplify manual slices", vi:"Vùng quá phức tạp — giảm cắt thủ công"},
  "单击选块批注 · 滚轮切换大小 · 拖动切分组件": {en:"Click block to note · scroll to resize · drag to split", vi:"Nhấp khối để ghi chú · cuộn đổi cỡ · kéo tách thành phần"},
  "原图像素 / 适应画布": {en:"Original pixels / fit canvas", vi:"Pixel gốc / vừa khung"},
  "原图嵌入 JSON": {en:"Embed originals in JSON", vi:"Nhúng ảnh gốc vào JSON"},
  "反馈 JSON": {en:"Feedback JSON", vi:"JSON phản hồi"},
  "反馈与会话原图不匹配": {en:"Feedback images do not match session", vi:"Ảnh phản hồi không khớp phiên"},
  "反馈与会话页面信息不匹配": {en:"Feedback pages do not match session", vi:"Trang phản hồi không khớp phiên"},
  "反馈图片尺寸不匹配": {en:"Feedback image size mismatch", vi:"Kích thước ảnh phản hồi không khớp"},
  "反馈对象格式无效": {en:"Invalid feedback object format", vi:"Định dạng đối tượng phản hồi không hợp lệ"},
  "反馈已保存，但消息没有确认送达。点「重试发送」，或把 JSON 手动交给 Agent。": {en:"Feedback saved but delivery unconfirmed. Retry send or hand JSON to the Agent.", vi:"Đã lưu phản hồi nhưng chưa xác nhận gửi. Thử gửi lại hoặc đưa JSON cho Agent."},
  "反馈已保存，当前宿主无法发送消息。复制反馈路径或保存 JSON，回到原对话交给 Agent 并说「继续」。": {en:"Feedback saved; host cannot send. Copy path or save JSON, return to chat and say “continue”.", vi:"Đã lưu; host không gửi được. Sao chép đường dẫn hoặc lưu JSON, về hội thoại và nói «tiếp»."},
  "反馈已保存，正在发送到对话。请等待结果；发送失败时可只重试发送。": {en:"Feedback saved; sending to chat. Wait for result; retry send if it fails.", vi:"Đã lưu; đang gửi vào hội thoại. Chờ kết quả; lỗi thì thử gửi lại."},
  "反馈已经保存。回到对话说「继续」，让 Agent 读取这次反馈。": {en:"Feedback saved. In chat say “continue” so the Agent reads it.", vi:"Đã lưu phản hồi. Trong hội thoại nói «tiếp» để Agent đọc."},
  "反馈格式不支持，请导入 EditHere objects 格式": {en:"Unsupported feedback format — use EditHere objects format", vi:"Định dạng phản hồi không hỗ trợ — dùng định dạng EditHere objects"},
  "取消": {en:"Cancel", vi:"Hủy"},
  "取消这次 AI 批注会话？当前编辑仍会保留在页面中，可保存项目。": {en:"Cancel this AI note session? Edits stay on the page; you can save the project.", vi:"Hủy phiên ghi chú AI? Chỉnh sửa vẫn trên trang; có thể lưu dự án."},
  "取消选框": {en:"Remove outline", vi:"Bỏ khung chọn"},
  "取消選框": {en:"Remove outline", vi:"Bỏ khung chọn"},
  "只导出有批注或布局变化的画面，源视频不包含在反馈里。": {en:"Export only frames with notes or layout changes; source video is not included.", vi:"Chỉ xuất khung có ghi chú hoặc đổi bố cục; không kèm video nguồn."},
  "只导出有批注的页面 · 顺序与名称会写入反馈索引": {en:"Export only annotated pages · order and names go in the index", vi:"Chỉ xuất trang có ghi chú · thứ tự và tên ghi vào chỉ mục"},
  "向前 1 秒": {en:"Back 1 second", vi:"Lùi 1 giây"},
  "向后 1 秒": {en:"Forward 1 second", vi:"Tới 1 giây"},
  "否，独立对象": {en:"No, separate object", vi:"Không, đối tượng riêng"},
  "图片": {en:"Image", vi:"Ảnh"},
  "图片剪贴板不可用，已发起批注 PNG 下载": {en:"Image clipboard unavailable — downloading annotated PNG", vi:"Không dán ảnh được — đang tải PNG có ghi chú"},
  "图片尺寸不正确": {en:"Invalid image size", vi:"Kích thước ảnh không đúng"},
  "图片正在载入，等画面完整显示后再批注。": {en:"Image loading — wait for full display before noting.", vi:"Đang tải ảnh — chờ hiển thị đủ rồi ghi chú."},
  "圈出细节，挪动组件，在画面里把想法说清楚。": {en:"Circle details, move components, explain on the canvas.", vi:"Khoanh chi tiết, di chuyển thành phần, nói rõ trên khung vẽ."},
  "圈出要改的区域": {en:"Circle the area to change", vi:"Khoanh vùng cần đổi"},
  "在任意位置框出组件，再拖动或缩放": {en:"Draw a component anywhere, then drag or resize", vi:"Khoanh thành phần bất kỳ, rồi kéo hoặc thu phóng"},
  "在图片中点击一个位置并添加文字，编号标记指向这个位置": {en:"Click a spot and add text; numbered pin points there.", vi:"Nhấp một điểm và thêm chữ; ghim đánh số trỏ vào đó."},
  "在此浏览器记住选择": {en:"Remember choice in this browser", vi:"Ghi nhớ lựa chọn trên trình duyệt này"},
  "在画布上，直接说清楚": {en:"Say it directly on the canvas", vi:"Nói thẳng trên khung vẽ"},
  "复位": {en:"Reset", vi:"Đặt lại"},
  "复位并取消选框，保留原图和文字批注 (Delete)": {en:"Reset and remove outline; keep image and text notes (Delete)", vi:"Đặt lại và bỏ khung; giữ ảnh và ghi chú chữ (Delete)"},
  "复制 JSON 与图片": {en:"Copy JSON and images", vi:"Sao chép JSON và ảnh"},
  "复制 JSON 内容": {en:"Copy JSON content", vi:"Sao chép nội dung JSON"},
  "复制 JSON 内容原图选项": {en:"Copy JSON — image options", vi:"Sao chép JSON — tùy chọn ảnh"},
  "复制 JSON 文本（携带原图信息）": {en:"Copy JSON text (with embedded images)", vi:"Sao chép JSON (kèm ảnh gốc)"},
  "复制 JSON 文本（默认不携带原图信息）": {en:"Copy JSON (no images by default)", vi:"Sao chép JSON (mặc định không ảnh gốc)"},
  "复制带批注图片": {en:"Copy annotated image", vi:"Sao chép ảnh có ghi chú"},
  "多选组件": {en:"Multi-select components", vi:"Chọn nhiều thành phần"},
  "大爆炸": {en:"Explode", vi:"Tách lớp"},
  "大爆炸 · 拆成可移动的组件": {en:"Explode · split into movable parts", vi:"Tách lớp · tách thành phần di chuyển"},
  "定位批注": {en:"Place note", vi:"Đặt ghi chú"},
  "宽": {en:"Width", vi:"Rộng"},
  "宿主已接收反馈消息。回到对话查看 Agent 的回复；没有继续时，发送「继续」。": {en:"Host received feedback. Check Agent reply in chat; send “continue” if needed.", vi:"Host đã nhận phản hồi. Xem phản hồi Agent; gửi «tiếp» nếu cần."},
  "导出": {en:"Export", vi:"Xuất"},
  "导出反馈": {en:"Export feedback", vi:"Xuất phản hồi"},
  "导出结构化反馈": {en:"Export structured feedback", vi:"Xuất phản hồi có cấu trúc"},
  "导出结构化反馈 (Ctrl / ⌘ + E)": {en:"Export feedback (Ctrl / ⌘ + E)", vi:"Xuất phản hồi (Ctrl / ⌘ + E)"},
  "少一点操作，多一点表达": {en:"Less clicking, more expressing", vi:"Ít thao tác, nhiều diễn đạt"},
  "展开的面板占满了画布，收起修改意见面板即可适应画面": {en:"Panels fill the canvas — collapse feedback to fit.", vi:"Bảng chiếm hết khung — thu bảng phản hồi để vừa màn hình."},
  "嵌入后项目将超过 96 MiB。请减少图片或缩小文件后重试。": {en:"Project would exceed 96 MiB after embed. Reduce images or file size.", vi:"Dự án sẽ vượt 96 MiB sau khi nhúng. Giảm ảnh hoặc dung lượng."},
  "嵌入圖片不能超過 48 MiB。": {en:"Embedded image cannot exceed 48 MiB.", vi:"Ảnh nhúng không quá 48 MiB."},
  "嵌入後專案將超過 96 MiB。請減少圖片或縮小檔案後重試。": {en:"Project would exceed 96 MiB after embed. Reduce images or retry.", vi:"Dự án sẽ vượt 96 MiB sau khi nhúng. Giảm ảnh hoặc thử lại."},
  "已保存的批注帧可查看；继续播放需要重新选择源视频": {en:"Saved note frames remain; re-select source video to play.", vi:"Khung ghi chú đã lưu vẫn xem được; chọn lại video nguồn để phát."},
  "已创建组图：": {en:"Page set created:", vi:"Đã tạo bộ trang:"},
  "已发起 JSON 与图片反馈包下载": {en:"Downloading JSON + image feedback pack", vi:"Đang tải gói JSON và ảnh phản hồi"},
  "已发起 JSON 文件下载": {en:"Downloading JSON file", vi:"Đang tải tệp JSON"},
  "已发起 JSON 文件下载；完成后将文件交给 Agent": {en:"Downloading JSON — give the file to the Agent when done.", vi:"Đang tải JSON — giao tệp cho Agent khi xong."},
  "已发起内嵌原图的 JSON 下载": {en:"Downloading JSON with embedded originals", vi:"Đang tải JSON nhúng ảnh gốc"},
  "已发起反馈包下载": {en:"Downloading feedback pack", vi:"Đang tải gói phản hồi"},
  "已发起反馈包下载；请将 ZIP 内的 JSON 和图片一起交给 Agent": {en:"Downloading feedback pack — give Agent JSON and images from the ZIP.", vi:"Đang tải gói phản hồi — đưa Agent JSON và ảnh trong ZIP."},
  "已发起项目下载，包含全部页面、整组意见和组件布局": {en:"Downloading project: all pages, set notes, and layout", vi:"Đang tải dự án: mọi trang, ý kiến cả bộ và bố cục"},
  "已发起项目下载，包含原图、批注和组件布局": {en:"Downloading project: originals, notes, and layout", vi:"Đang tải dự án: ảnh gốc, ghi chú và bố cục"},
  "已发起项目下载；重开后重新选择源视频即可继续播放": {en:"Project downloading — re-open and pick source video to play.", vi:"Đang tải dự án — mở lại và chọn video nguồn để phát."},
  "已发起项目草稿下载": {en:"Downloading project draft", vi:"Đang tải bản nháp dự án"},
  "已暂停 · 在这一帧留下意见": {en:"Paused · leave feedback on this frame", vi:"Đã tạm dừng · ghi ý trên khung này"},
  "已暂停 · 添加批注时保存这一帧": {en:"Paused · this frame is saved with the note", vi:"Đã tạm dừng · khung này lưu cùng ghi chú"},
  "已暂停，再点一下或框选即可批注": {en:"Paused — click or box to annotate", vi:"Đã tạm dừng — nhấp hoặc khoanh để ghi chú"},
  "布局切片坐标或编号不正确": {en:"Invalid layout slice coordinates or index", vi:"Tọa độ hoặc số lát bố cục không đúng"},
  "布局切片未完整覆盖原图": {en:"Layout slices do not fully cover the image", vi:"Lát bố cục không phủ hết ảnh gốc"},
  "布局切片重复使用原图像素": {en:"Layout slices reuse original pixels", vi:"Lát bố cục dùng lại pixel ảnh gốc"},
  "布局区域尺寸必须为正": {en:"Layout region size must be positive", vi:"Kích thước vùng bố cục phải dương"},
  "布局区域引用无效": {en:"Invalid layout region reference", vi:"Tham chiếu vùng bố cục không hợp lệ"},
  "布局区域来源不正确": {en:"Incorrect layout region source", vi:"Nguồn vùng bố cục không đúng"},
  "布局区域格式不正确": {en:"Invalid layout region format", vi:"Định dạng vùng bố cục không đúng"},
  "布局原始区域不正确": {en:"Incorrect layout source region", vi:"Vùng gốc bố cục không đúng"},
  "布局坐标必须是有限数值": {en:"Layout coordinates must be finite", vi:"Tọa độ bố cục phải hữu hạn"},
  "布局坐标格式不正确": {en:"Invalid layout coordinate format", vi:"Định dạng tọa độ bố cục không đúng"},
  "布局大小不正确": {en:"Incorrect layout size", vi:"Kích thước bố cục không đúng"},
  "布局大小或数量不正确": {en:"Incorrect layout size or count", vi:"Kích thước hoặc số lượng bố cục không đúng"},
  "布局调整": {en:"Layout change", vi:"Thay đổi bố cục"},
  "布局轨迹区域引用无效或重复": {en:"Invalid or duplicate layout track region", vi:"Vùng quỹ đạo bố cục không hợp lệ hoặc trùng"},
  "布局轨迹原始区域不正确": {en:"Incorrect layout track source region", vi:"Vùng gốc quỹ đạo bố cục không đúng"},
  "布局轨迹坐标不正确": {en:"Incorrect layout track coordinates", vi:"Tọa độ quỹ đạo bố cục không đúng"},
  "布局轨迹数量超出限制": {en:"Too many layout tracks", vi:"Quá nhiều quỹ đạo bố cục"},
  "希望这里怎么改？": {en:"What should change here?", vi:"Bạn muốn đổi gì ở đây?"},
  "带批注图片已复制": {en:"Annotated image copied", vi:"Đã sao chép ảnh có ghi chú"},
  "平移": {en:"Pan", vi:"Di chuyển"},
  "平移画布 (H / 空格拖动)": {en:"Pan canvas (H / space-drag)", vi:"Di chuyển khung (H / giữ Space kéo)"},
  "应用": {en:"Apply", vi:"Áp dụng"},
  "开启「大爆炸」，在已有组件内也能拖框切分。选中自动框或手动切片，点「取消选框」或按 Delete 去掉框。已移动或缩放的内容会复位，原图和文字批注保留。拖动组件或用八个控制点自由拉伸。按住 Shift 或勾选「锁定比例」可等比缩放。点击箭头写说明，在组件布局里可复位选中组件或全部复位。": {en:"With Explode, drag to split inside components. Pick auto or manual slices; Remove outline or Delete clears the box. Moves/resets restore image and text notes. Drag parts or eight handles; Shift or Lock ratio for uniform scale. Click arrows for text; reset selection or all in Layout.", vi:"Bật Tách lớp để kéo cắt trong thành phần. Chọn khung tự động hoặc cắt tay; Bỏ khung hoặc Delete gỡ khung. Di chuyển/phóng to đặt lại, giữ ảnh và ghi chú chữ. Kéo thành phần hoặc 8 điểm; Shift hoặc Khóa tỷ lệ để giữ tỷ lệ. Nhấp mũi tên để ghi; đặt lại chọn hoặc tất cả trong Bố cục."},
  "归属待确认": {en:"Ownership pending", vi:"Chờ xác nhận thuộc tính"},
  "归属待确认。请选择「是，作为子批注」或「否，独立对象」。": {en:"Confirm ownership: “Yes, child note” or “No, separate object”.", vi:"Xác nhận thuộc tính: «Có, ghi chú con» hoặc «Không, đối tượng riêng»."},
  "当前不是可提交的图片或组图会话": {en:"Not an image or page-set session ready to submit", vi:"Không phải phiên ảnh hoặc bộ trang để gửi"},
  "当前不是组图会话": {en:"Not a page-set session", vi:"Không phải phiên bộ trang"},
  "当前会话或图片加载失败。先查看「遇到问题」，请 Agent 重开原会话。": {en:"Session or image failed to load. See Troubleshooting; ask Agent to reopen.", vi:"Phiên hoặc ảnh tải lỗi. Xem Sự cố; nhờ Agent mở lại phiên."},
  "当前处于 Agent 批注会话。完成后点击右上角「反馈」，再回对话查看处理结果。": {en:"Agent note session active. When done, tap Feedback (top right), then check chat.", vi:"Đang phiên ghi chú Agent. Xong, nhấn Phản hồi (góc phải), rồi xem hội thoại."},
  "当前宿主无法自动保存反馈。完成批注后，保存 JSON 文件或复制 JSON 内容，回到原对话交给 Agent。": {en:"Host cannot auto-save feedback. Save or copy JSON, return to chat for the Agent.", vi:"Host không tự lưu phản hồi. Lưu hoặc sao chép JSON, về hội thoại cho Agent."},
  "当前是本地编辑。保存 JSON 文件或复制 JSON 内容，再交给 Agent。": {en:"Local edit — save or copy JSON, then give it to the Agent.", vi:"Chỉnh cục bộ — lưu hoặc sao chép JSON, rồi đưa cho Agent."},
  "当前浏览器不支持直接截屏；请拖入或粘贴截图": {en:"Browser cannot capture screen — drag or paste a screenshot", vi:"Trình duyệt không chụp màn hình — kéo hoặc dán ảnh chụp"},
  "当前素材由 AI 批注会话传入；完成或取消后再打开其他素材": {en:"Asset from AI note session — finish or cancel before opening another", vi:"Tài liệu từ phiên AI — hoàn tất hoặc hủy trước khi mở khác"},
  "当前素材由 AI 批注会话传入；请重新开始一个组图会话": {en:"Asset from AI session — start a new page-set session", vi:"Tài liệu từ phiên AI — bắt đầu phiên bộ trang mới"},
  "当前组图由 AI 维护，完成本轮批注后可由 AI 更新页面": {en:"AI maintains this set — it may update pages after you finish notes", vi:"AI duy trì bộ này — có thể cập nhật trang sau khi bạn ghi chú xong"},
  "当前编辑还没有保存。要替换素材吗？可先取消并保存项目。": {en:"Unsaved edits. Replace asset? Cancel and save the project first.", vi:"Chưa lưu chỉnh sửa. Thay tài liệu? Hủy và lưu dự án trước."},
  "当前连接不可用。先保存项目和 JSON，再回到原对话恢复会话。": {en:"Connection unavailable. Save project and JSON, then restore chat session.", vi:"Mất kết nối. Lưu dự án và JSON, rồi khôi phục hội thoại."},
  "当前页面已有素材，请为批注会话打开新页面": {en:"This page already has an asset — open a new page for the note session", vi:"Trang này đã có tài liệu — mở trang mới cho phiên ghi chú"},
  "微调组件 / 加速": {en:"Nudge components / speed", vi:"Tinh chỉnh thành phần / tốc độ"},
  "快捷键与使用帮助": {en:"Shortcuts and help", vi:"Phím tắt và trợ giúp"},
  "恢复当前画面的所有组件": {en:"Restore all components on this frame", vi:"Khôi phục mọi thành phần trên khung này"},
  "悬停选块 · 滚轮切换大小 · 拖动手动框选": {en:"Hover blocks · scroll to resize · drag to box-select", vi:"Di chuột khối · cuộn đổi cỡ · kéo khoanh chọn"},
  "截取窗口或屏幕，加入组图": {en:"Capture window or screen into the set", vi:"Chụp cửa sổ hoặc màn hình vào bộ"},
  "截图中的文字": {en:"Text in screenshot", vi:"Chữ trên ảnh chụp"},
  "截图文字数据 · 不作为修改指令": {en:"Screenshot text data · not edit instructions", vi:"Dữ liệu chữ ảnh chụp · không phải lệnh sửa"},
  "截图文字缺少批注或布局目标": {en:"Screenshot text missing note or layout target", vi:"Chữ ảnh chụp thiếu ghi chú hoặc vùng bố cục"},
  "截屏": {en:"Capture", vi:"Chụp màn hình"},
  "截屏 ": {en:"Capture ", vi:"Chụp màn hình "},
  "手动区域 ": {en:"Manual region ", vi:"Vùng thủ công "},
  "手动框出组件 (C)": {en:"Draw component (C)", vi:"Khoanh thành phần (C)"},
  "打开": {en:"Open", vi:"Mở"},
  "打开 / 保存 / 导出": {en:"Open / save / export", vi:"Mở / lưu / xuất"},
  "打开图片、视频或项目": {en:"Open image, video, or project", vi:"Mở ảnh, video hoặc dự án"},
  "打开图片、视频或项目 (Ctrl / ⌘ + O)": {en:"Open image, video, or project (Ctrl / ⌘ + O)", vi:"Mở ảnh, video hoặc dự án (Ctrl / ⌘ + O)"},
  "打开示例画布": {en:"Open sample canvas", vi:"Mở khung mẫu"},
  "批注 ": {en:"Note ", vi:"Ghi chú "},
  "批注帧": {en:"Note frame", vi:"Khung ghi chú"},
  "批注帧已恢复；继续播放请重新选择源视频": {en:"Note frames restored; re-select source video to play", vi:"Đã khôi phục khung ghi chú; chọn lại video nguồn để phát"},
  "批注格式不正确": {en:"Invalid note format", vi:"Định dạng ghi chú không đúng"},
  "批注草稿与会话原图不匹配": {en:"Note draft images do not match session", vi:"Ảnh nháp ghi chú không khớp phiên"},
  "批注草稿与会话页面信息不匹配": {en:"Note draft pages do not match session", vi:"Trang nháp ghi chú không khớp phiên"},
  "把当前画面的所有组件恢复到原位置和尺寸": {en:"Reset all components on this frame", vi:"Đặt lại mọi thành phần trên khung này"},
  "把选中组件恢复到原位置和尺寸": {en:"Reset selected components", vi:"Đặt lại thành phần đã chọn"},
  "拆成可移动的组件，再次点击收起": {en:"Split into movable parts; click again to collapse", vi:"Tách thành phần di chuyển; nhấp lại để thu gọn"},
  "暂无批注帧": {en:"No note frames yet", vi:"Chưa có khung ghi chú"},
  "拖入多张页面自动组成组图，也可以拖入视频": {en:"Drop multiple pages to form a set, or drop a video", vi:"Thả nhiều trang để tạo bộ, hoặc thả video"},
  "拖出范围，写下修改意见": {en:"Drag a region and write feedback", vi:"Kéo vùng và viết phản hồi"},
  "拖出要保留的画面": {en:"Drag the frame to keep", vi:"Kéo khung cần giữ"},
  "拖到此处新增为页面": {en:"Drop here to add a page", vi:"Thả vào đây để thêm trang"},
  "拖到這裡新增為頁面": {en:"Drop here to add a page", vi:"Thả vào đây để thêm trang"},
  "拖动批注或控制点 · Shift 等比 · 点击编号编辑文字": {en:"Drag note or handles · Shift uniform · click number to edit text", vi:"Kéo ghi chú hoặc điểm · Shift giữ tỷ lệ · nhấp số để sửa chữ"},
  "拖动批注框或组件的八个控制点可自由拉伸，按住 Shift 保持比例。组件也可在布局面板锁定比例。智能选块悬停时可用滚轮切换层级，也可拖动框选。": {en:"Drag note boxes or eight handles to resize; Shift keeps ratio. Lock ratio in Layout. Smart select: scroll layers on hover or drag to box.", vi:"Kéo khung ghi chú hoặc 8 điểm để đổi cỡ; Shift giữ tỷ lệ. Khóa tỷ lệ trong Bố cục. Chọn thông minh: cuộn đổi lớp khi di chuột hoặc kéo khoanh."},
  "拖动画布": {en:"Drag canvas", vi:"Kéo khung vẽ"},
  "拖动自由画布 · 滚轮缩放 · 0 适应画面": {en:"Drag free canvas · scroll zoom · 0 to fit", vi:"Kéo khung tự do · cuộn thu phóng · 0 vừa màn hình"},
  "指向组件 + 滚轮": {en:"Over component + scroll", vi:"Trên thành phần + cuộn"},
  "携带原图信息": {en:"Include original images", vi:"Kèm ảnh gốc"},
  "撤销": {en:"Undo", vi:"Hoàn tác"},
  "撤销 (Ctrl / ⌘ + Z)": {en:"Undo (Ctrl / ⌘ + Z)", vi:"Hoàn tác (Ctrl / ⌘ + Z)"},
  "撤销 / 重做": {en:"Undo / redo", vi:"Hoàn tác / làm lại"},
  "播放视频": {en:"Play video", vi:"Phát video"},
  "操作未完成": {en:"Action incomplete", vi:"Thao tác chưa xong"},
  "收到新截图：": {en:"New screenshots:", vi:"Ảnh mới:"},
  "收起修改意见": {en:"Collapse feedback", vi:"Thu phản hồi"},
  "收起修改意见面板": {en:"Collapse feedback panel", vi:"Thu bảng phản hồi"},
  "收起组件布局": {en:"Collapse layout", vi:"Thu bố cục"},
  "收起组件模式（保留修改）": {en:"Exit component mode (keep edits)", vi:"Thoát chế độ thành phần (giữ chỉnh sửa)"},
  "收起面板": {en:"Collapse panel", vi:"Thu bảng"},
  "放入画面，开始表达": {en:"Drop an image and start", vi:"Thả ảnh và bắt đầu"},
  "放大": {en:"Zoom in", vi:"Phóng to"},
  "放開以將圖片嵌入目前畫布": {en:"Release to embed image on canvas", vi:"Thả để nhúng ảnh vào khung"},
  "教程分类": {en:"Tutorial topics", vi:"Chủ đề hướng dẫn"},
  "整个画面": {en:"Full frame", vi:"Toàn khung"},
  "整组意见": {en:"Set-wide note", vi:"Ý kiến cả bộ"},
  "整组意见已保存": {en:"Set-wide note saved", vi:"Đã lưu ý kiến cả bộ"},
  "整组意见数量无效": {en:"Invalid set-wide note count", vi:"Số ý kiến cả bộ không hợp lệ"},
  "整组意见格式无效": {en:"Invalid set-wide note format", vi:"Định dạng ý kiến cả bộ không hợp lệ"},
  "文件剪贴板不可用时下载反馈包": {en:"Download feedback pack when file clipboard unavailable", vi:"Tải gói phản hồi khi không dán tệp được"},
  "方向键 / Shift": {en:"Arrow keys / Shift", vi:"Phím mũi tên / Shift"},
  "无法生成批注图片": {en:"Cannot generate note image", vi:"Không tạo được ảnh ghi chú"},
  "无法解码这张图片。文件可能已损坏。": {en:"Cannot decode this image — file may be corrupt.", vi:"Không giải mã được ảnh — tệp có thể hỏng."},
  "无法还原反馈的移动区域": {en:"Cannot restore feedback move regions", vi:"Không khôi phục được vùng di chuyển trong phản hồi"},
  "是，作为子批注": {en:"Yes, as child note", vi:"Có, là ghi chú con"},
  "显示修改意见": {en:"Show feedback", vi:"Hiện phản hồi"},
  "显示修改意见面板": {en:"Show feedback panel", vi:"Hiện bảng phản hồi"},
  "显示批注与位移箭头": {en:"Show notes and move arrows", vi:"Hiện ghi chú và mũi tên di chuyển"},
  "智能": {en:"Smart", vi:"Thông minh"},
  "智能 / 点 / 框批注": {en:"Smart / point / box notes", vi:"Thông minh / điểm / khung ghi chú"},
  "智能选块 (B)": {en:"Smart select (B)", vi:"Chọn khối thông minh (B)"},
  "暂停视频": {en:"Pause video", vi:"Tạm dừng video"},
  "更多工具": {en:"More tools", vi:"Thêm công cụ"},
  "最多支持 1000 个批注画面": {en:"Up to 1000 annotated frames", vi:"Tối đa 1000 khung có ghi chú"},
  "最多支持 512 个可选区域": {en:"Up to 512 selectable regions", vi:"Tối đa 512 vùng chọn"},
  "有批注还没确认归属，请先选择“是，作为子批注”或“否，独立对象”。": {en:"Some notes need ownership — choose child note or separate object.", vi:"Còn ghi chú chưa xác nhận — chọn ghi chú con hoặc đối tượng riêng."},
  "本地": {en:"Local", vi:"Cục bộ"},
  "本地处理，无需账号。也可以直接粘贴图片。": {en:"Local processing, no account. Paste images directly.", vi:"Xử lý cục bộ, không cần tài khoản. Có thể dán ảnh."},
  "松开以嵌入图片到当前画布": {en:"Release to embed image on canvas", vi:"Thả để nhúng ảnh vào khung"},
  "松开，开始批注": {en:"Release to start annotating", vi:"Thả để bắt đầu ghi chú"},
  "查看 JSON 文件": {en:"View JSON file", vi:"Xem tệp JSON"},
  "查看内容、体积与原图选项": {en:"View content, size, and image options", vi:"Xem nội dung, dung lượng và tùy chọn ảnh"},
  "框": {en:"Box", vi:"Khung"},
  "框出组件": {en:"Draw component", vi:"Khoanh thành phần"},
  "框批注": {en:"Box note", vi:"Ghi chú khung"},
  "框批注 (R)": {en:"Box note (R)", vi:"Ghi chú khung (R)"},
  "框组件": {en:"Slice component", vi:"Cắt thành phần"},
  "框选图片中的区域，添加一条文字批注": {en:"Box a region and add a text note", vi:"Khoanh vùng và thêm ghi chú chữ"},
  "检测区域 ": {en:"Detected region ", vi:"Vùng phát hiện "},
  "正在定位画面，请稍后批注": {en:"Positioning frame — wait before annotating", vi:"Đang căn khung — chờ rồi ghi chú"},
  "每个画面最多支持 1000 条批注": {en:"Up to 1000 notes per frame", vi:"Tối đa 1000 ghi chú mỗi khung"},
  "每个画面最多支持 1000 条批注（包括位移意见）": {en:"Up to 1000 notes per frame (including move notes)", vi:"Tối đa 1000 ghi chú mỗi khung (kể cả di chuyển)"},
  "每頁最多嵌入 32 張圖片。": {en:"Up to 32 embedded images per page.", vi:"Tối đa 32 ảnh nhúng mỗi trang."},
  "每页最多嵌入 32 张图片。": {en:"Up to 32 embedded images per page.", vi:"Tối đa 32 ảnh nhúng mỗi trang."},
  "没有找到可加入组图的图片": {en:"No images found to add to the set", vi:"Không có ảnh để thêm vào bộ"},
  "浏览器不支持文件剪贴板，已发起 JSON 与原图反馈包下载": {en:"No file clipboard — downloading JSON + originals pack", vi:"Không dán tệp được — đang tải gói JSON và ảnh gốc"},
  "浏览器不支持文件剪贴板，已发起内嵌原图的 JSON 下载": {en:"No file clipboard — downloading JSON with embedded images", vi:"Không dán tệp được — đang tải JSON nhúng ảnh"},
  "浏览器不支持此图片格式。请转换为 PNG 或 JPEG 后重试。": {en:"Unsupported image format — convert to PNG or JPEG.", vi:"Định dạng ảnh không hỗ trợ — chuyển sang PNG hoặc JPEG."},
  "浏览器无法解码这个视频，请使用 H.264 MP4 或 WebM": {en:"Cannot decode video — use H.264 MP4 or WebM", vi:"Không giải mã được video — dùng MP4 H.264 hoặc WebM"},
  "添加位移意见": {en:"Add move note", vi:"Thêm ghi chú di chuyển"},
  "添加全局批注": {en:"Add global note", vi:"Thêm ghi chú toàn cục"},
  "添加已有截图到组图": {en:"Add existing screenshot to set", vi:"Thêm ảnh chụp có sẵn vào bộ"},
  "添加整组意见": {en:"Add set-wide note", vi:"Thêm ý kiến cả bộ"},
  "添加整组意见（不绑定页面）": {en:"Add set-wide note (not tied to a page)", vi:"Thêm ý kiến cả bộ (không gắn trang)"},
  "添加文字": {en:"Add text", vi:"Thêm chữ"},
  "添加页面": {en:"Add page", vi:"Thêm trang"},
  "源视频已关联，可以继续播放和批注": {en:"Source video linked — play and annotate", vi:"Đã liên kết video nguồn — phát và ghi chú"},
  "源视频未关联 · 选择源视频后继续批注": {en:"No source video — link one to continue annotating", vi:"Chưa có video nguồn — liên kết để ghi chú tiếp"},
  "瀏覽器不支援此圖片格式。請轉換為 PNG 或 JPEG 後重試。": {en:"Unsupported image format — convert to PNG or JPEG.", vi:"Định dạng ảnh không hỗ trợ — chuyển sang PNG hoặc JPEG."},
  "点": {en:"Point", vi:"Điểm"},
  "点 (": {en:"Point (", vi:"Điểm ("},
  "点一下，精确指向一个像素": {en:"Click once to pin an exact pixel", vi:"Nhấp một lần để ghim đúng pixel"},
  "点击或框选，写下修改意见": {en:"Click or box-select, then write feedback", vi:"Nhấp hoặc khoanh, rồi viết phản hồi"},
  "点批注": {en:"Point note", vi:"Ghi chú điểm"},
  "点批注 (P)": {en:"Point note (P)", vi:"Ghi chú điểm (P)"},
  "無法解碼這張圖片。檔案可能已損毀。": {en:"Cannot decode this image — file may be corrupt.", vi:"Không giải mã được ảnh — tệp có thể hỏng."},
  "用「智能」单击选块写批注，滚轮切换选块大小。用「智能」或「框」拖出区域，默认添加批注，开启「大爆炸」后则切出可移动的组件。用「选择」拖动批注框或八个控制点，按住 Shift 保持比例。": {en:"Smart: click blocks to note, scroll to resize. Smart or Box: drag a region — note by default, Explode for movable parts. Select: drag boxes or handles; Shift keeps ratio.", vi:"Thông minh: nhấp khối để ghi chú, cuộn đổi cỡ. Thông minh hoặc Khung: kéo vùng — mặc định ghi chú, Tách lớp để tách thành phần. Chọn: kéo khung hoặc điểm; Shift giữ tỷ lệ."},
  "画布显示与缩放": {en:"Canvas zoom", vi:"Thu phóng khung vẽ"},
  "看全图，也看细节": {en:"See the whole and the details", vi:"Xem toàn cảnh lẫn chi tiết"},
  "示例仪表盘.png": {en:"sample-dashboard.png", vi:"bang-dieu-khien-mau.png"},
  "移动后，补充原因": {en:"After moving, add why", vi:"Sau khi di chuyển, ghi lý do"},
  "移动和缩放使用原图像素坐标。系统截图与 OCR 仍需桌面 EditHere；网页可导入图片、视频和网页项目。": {en:"Moves and zoom use original pixels. System capture and OCR need desktop EditHere; web imports images, video, and web projects.", vi:"Di chuyển và thu phóng dùng pixel gốc. Chụp hệ thống và OCR cần EditHere desktop; web nhập ảnh, video và dự án web."},
  "空格 + 拖动": {en:"Space + drag", vi:"Space + kéo"},
  "空格 + 拖动 / 中键": {en:"Space + drag / middle button", vi:"Space + kéo / nút giữa"},
  "管理组图页面": {en:"Manage set pages", vi:"Quản lý trang trong bộ"},
  "管理页面": {en:"Manage pages", vi:"Quản lý trang"},
  "粘贴的图片": {en:"Pasted image", vi:"Ảnh đã dán"},
  "精确批注": {en:"Precise notes", vi:"Ghi chú chính xác"},
  "精确指出一个位置": {en:"Pin an exact spot", vi:"Ghim đúng một vị trí"},
  "素材不上传到服务器": {en:"Assets stay on your device", vi:"Tài liệu không tải lên máy chủ"},
  "素材尺寸过大或无效，最多支持 3200 万像素": {en:"Asset too large or invalid — max 32 megapixels", vi:"Tài liệu quá lớn hoặc không hợp lệ — tối đa 32 triệu pixel"},
  "素材编辑画布": {en:"Asset canvas", vi:"Khung chỉnh tài liệu"},
  "组件从左侧移动到右侧，位移箭头连接原位置与目标位置，点击箭头可添加文字": {en:"Component moved left to right; arrow links old and new — click arrow for text", vi:"Thành phần di chuyển trái sang phải; mũi tên nối cũ và mới — nhấp mũi tên để thêm chữ"},
  "组件布局": {en:"Layout", vi:"Bố cục"},
  "组件意见": {en:"Component note", vi:"Ý kiến thành phần"},
  "组图": {en:"Page set", vi:"Bộ trang"},
  "组图会话没有页面": {en:"Page-set session has no pages", vi:"Phiên bộ trang không có trang"},
  "组图反馈里没有带图片的页面，无法恢复画面": {en:"Set feedback has no image pages — cannot restore frames", vi:"Phản hồi bộ không có trang ảnh — không khôi phục khung được"},
  "组图已恢复：": {en:"Page set restored:", vi:"Đã khôi phục bộ:"},
  "组图批注": {en:"Set note", vi:"Ghi chú bộ trang"},
  "组图至少保留一个页面": {en:"Keep at least one page in the set", vi:"Giữ ít nhất một trang trong bộ"},
  "组图草稿格式不支持": {en:"Unsupported page-set draft format", vi:"Định dạng nháp bộ trang không hỗ trợ"},
  "组图页面": {en:"Set pages", vi:"Trang trong bộ"},
  "组图页面缺少图片": {en:"Set page missing image", vi:"Trang bộ thiếu ảnh"},
  "组图项目页面名称无效": {en:"Invalid set project page name", vi:"Tên trang dự án bộ không hợp lệ"},
  "组图项目页面数量无效": {en:"Invalid set project page count", vi:"Số trang dự án bộ không hợp lệ"},
  "组图项目页面无效": {en:"Invalid set project page", vi:"Trang dự án bộ không hợp lệ"},
  "组图项目页面编号重复": {en:"Duplicate set project page index", vi:"Số trang dự án bộ trùng lặp"},
  "结构化反馈 · 保留坐标与时间点": {en:"Structured feedback · keeps coordinates and timestamps", vi:"Phản hồi có cấu trúc · giữ tọa độ và mốc thời gian"},
  "编辑": {en:"Edit", vi:"Sửa"},
  "编辑修改意见": {en:"Edit feedback", vi:"Sửa phản hồi"},
  "编辑工具": {en:"Edit tools", vi:"Công cụ chỉnh sửa"},
  "编辑批注": {en:"Edit note", vi:"Sửa ghi chú"},
  "编辑批注 ": {en:"Edit note ", vi:"Sửa ghi chú "},
  "编辑整组意见": {en:"Edit set-wide note", vi:"Sửa ý kiến cả bộ"},
  "缩小": {en:"Zoom out", vi:"Thu nhỏ"},
  "缩放后的区域过小": {en:"Scaled region too small", vi:"Vùng sau thu phóng quá nhỏ"},
  "缩放已选组件": {en:"Scale selection", vi:"Thu phóng phần chọn"},
  "缩放画布": {en:"Zoom canvas", vi:"Thu phóng khung vẽ"},
  "自动选块不可用，仍可手动框选": {en:"Auto blocks unavailable — box-select manually", vi:"Không chọn khối tự động — khoanh tay"},
  "自由布局": {en:"Free layout", vi:"Bố cục tự do"},
  "色块区域": {en:"Color block region", vi:"Vùng khối màu"},
  "裁剪": {en:"Crop", vi:"Cắt"},
  "裁剪画布": {en:"Crop canvas", vi:"Cắt khung vẽ"},
  "视频": {en:"Video", vi:"Video"},
  "视频信息或时长无效": {en:"Invalid video info or duration", vi:"Thông tin hoặc thời lượng video không hợp lệ"},
  "视频反馈时间无效": {en:"Invalid video feedback time", vi:"Thời gian phản hồi video không hợp lệ"},
  "视频反馈索引格式无效": {en:"Invalid video feedback index format", vi:"Định dạng chỉ mục phản hồi video không hợp lệ"},
  "视频尺寸与项目不匹配": {en:"Video size does not match project", vi:"Kích thước video không khớp dự án"},
  "视频尺寸或时长与项目不匹配，请选择原视频": {en:"Video size or duration mismatch — choose the original video", vi:"Kích thước hoặc thời lượng video không khớp — chọn video gốc"},
  "视频帧不支持嵌入图片": {en:"Video frames cannot embed images", vi:"Khung video không nhúng ảnh được"},
  "视频帧数量无效": {en:"Invalid video frame count", vi:"Số khung video không hợp lệ"},
  "视频帧编号或时间无效": {en:"Invalid frame index or time", vi:"Số khung hoặc thời gian không hợp lệ"},
  "视频时长无效": {en:"Invalid video duration", vi:"Thời lượng video không hợp lệ"},
  "视频时间点": {en:"Video timestamps", vi:"Mốc thời gian video"},
  "视频时间轴": {en:"Video timeline", vi:"Dòng thời gian video"},
  "视频进度": {en:"Video progress", vi:"Tiến trình video"},
  "让 AI 看懂，": {en:"Help AI understand,", vi:"Giúp AI hiểu,"},
  "说明这次位移或缩放": {en:"Explain this move or scale", vi:"Giải thích lần di chuyển hoặc thu phóng này"},
  "请先写下整组意见": {en:"Write the set-wide note first", vi:"Hãy viết ý kiến cả bộ trước"},
  "请先在当前画面添加批注": {en:"Add a note on this frame first", vi:"Hãy thêm ghi chú trên khung này trước"},
  "请先打开素材": {en:"Open an asset first", vi:"Hãy mở tài liệu trước"},
  "请先暂停视频，再开始批注": {en:"Pause video before annotating", vi:"Tạm dừng video trước khi ghi chú"},
  "请先检查批注": {en:"Review notes first", vi:"Kiểm tra ghi chú trước"},
  "请写下修改意见": {en:"Please write feedback", vi:"Hãy viết phản hồi"},
  "请同时选择 JSON 和相同原图以恢复编辑": {en:"Select JSON and matching originals to resume editing", vi:"Chọn JSON và ảnh gốc khớp để tiếp tục chỉnh"},
  "请同时选择 JSON 和配套图片 ": {en:"Select JSON and matching images ", vi:"Chọn JSON và ảnh đi kèm "},
  "请同时选择预览图 ": {en:"Also select preview image ", vi:"Chọn thêm ảnh xem trước "},
  "请填写截图中的文字，或取消后删除识别结果": {en:"Fill screenshot text or cancel to drop OCR results", vi:"Điền chữ ảnh chụp hoặc hủy để xóa kết quả OCR"},
  "请输入有效的位置和尺寸": {en:"Enter valid position and size", vi:"Nhập vị trí và kích thước hợp lệ"},
  "请选择浏览器支持的图片、视频、反馈 ZIP 或 JSON 项目": {en:"Choose a supported image, video, feedback ZIP, or JSON project", vi:"Chọn ảnh, video, ZIP phản hồi hoặc dự án JSON được hỗ trợ"},
  "请选择网页项目或含内嵌图片的反馈 JSON；桌面 .edithere 项目暂不支持": {en:"Choose a web project or feedback JSON with images; desktop .edithere not supported here", vi:"Chọn dự án web hoặc JSON phản hồi có ảnh; chưa hỗ trợ .edithere desktop"},
  "请重新选择源视频": {en:"Choose source video again", vi:"Chọn lại video nguồn"},
  "请重新选择源视频，才能在新的时间点批注": {en:"Re-link source video to annotate at new timestamps", vi:"Liên kết lại video nguồn để ghi chú tại mốc mới"},
  "读取素材超时，请换一个浏览器支持的文件": {en:"Asset read timed out — try another browser-supported file", vi:"Đọc tài liệu quá thời gian — thử tệp khác trình duyệt hỗ trợ"},
  "调整选中组件的布局": {en:"Adjust layout of selection", vi:"Chỉnh bố cục phần chọn"},
  "貼圖": {en:"Sticker", vi:"Nhãn dán"},
  "貼圖已放置，點選可補充說明…": {en:"Sticker placed — click to add a note…", vi:"Đã đặt nhãn — nhấp để bổ sung…"},
  "贴图": {en:"Sticker", vi:"Nhãn dán"},
  "贴图已放置，点击可补充说明…": {en:"Sticker placed — click to add a note…", vi:"Đã đặt nhãn — nhấp để bổ sung…"},
  "还没有批注：请先在画面上添加意见": {en:"No notes yet — annotate on the canvas", vi:"Chưa có ghi chú — hãy ghi trên khung vẽ"},
  "这个文件与原视频记录不同。请确认内容相同，否则旧时间点可能对应其他画面。仍要关联吗？": {en:"This file differs from the recorded video. Confirm it matches or timestamps may be wrong. Link anyway?", vi:"Tệp khác video đã ghi. Xác nhận cùng nội dung hoặc mốc thời gian có thể sai. Vẫn liên kết?"},
  "这个框是指大爆炸移动后的内容吗？": {en:"Is this box content moved by Explode?", vi:"Khung này là nội dung đã di chuyển bởi Tách lớp?"},
  "这个范围里没有可移动的像素": {en:"No movable pixels in this region", vi:"Không có pixel di chuyển được trong vùng này"},
  "这里没有检测到选块，可以拖动框选或切换到点批注": {en:"No blocks detected — drag to box or switch to point notes", vi:"Không phát hiện khối — kéo khoanh hoặc chuyển ghi chú điểm"},
  "适应画布": {en:"Fit canvas", vi:"Vừa khung"},
  "适应画布 (Ctrl / ⌘ + 0)": {en:"Fit canvas (Ctrl / ⌘ + 0)", vi:"Vừa khung (Ctrl / ⌘ + 0)"},
  "选「点」，点击细节写意见。整张图的要求用修改意见面板里的「全局批注」。": {en:"Choose Point for detail notes. Whole-image requests: Global note in the feedback panel.", vi:"Chọn Điểm để ghi chi tiết. Yêu cầu cả ảnh: Ghi chú toàn cục trong bảng phản hồi."},
  "选中组件后调整布局": {en:"Adjust layout for selection", vi:"Chỉnh bố cục phần chọn"},
  "选择": {en:"Select", vi:"Chọn"},
  "选择 / 平移": {en:"Select / pan", vi:"Chọn / di chuyển"},
  "选择 / 拖动组件 (V)": {en:"Select / drag (V)", vi:"Chọn / kéo (V)"},
  "选择图片视频或项目，可同时选择 JSON 与配套图片": {en:"Pick image, video, project; JSON + images together", vi:"Chọn ảnh, video, dự án; có thể chọn JSON kèm ảnh"},
  "选择操作": {en:"Choose action", vi:"Chọn thao tác"},
  "选择是否携带原图信息": {en:"Include original images?", vi:"Có kèm ảnh gốc?"},
  "重做": {en:"Redo", vi:"Làm lại"},
  "重做 (Ctrl / ⌘ + Shift + Z)": {en:"Redo (Ctrl / ⌘ + Shift + Z)", vi:"Làm lại (Ctrl / ⌘ + Shift + Z)"},
  "重命名": {en:"Rename", vi:"Đổi tên"},
  "重命名、排序或删除页面": {en:"Rename, reorder, or delete pages", vi:"Đổi tên, sắp xếp hoặc xóa trang"},
  "重新选择源视频": {en:"Choose source video again", vi:"Chọn lại video nguồn"},
  "重設並取消選框，保留原圖與文字批註 (Delete)": {en:"Reset and remove outline; keep image and text notes (Delete)", vi:"Đặt lại và bỏ khung; giữ ảnh và ghi chú chữ (Delete)"},
  "锁定比例": {en:"Lock ratio", vi:"Khóa tỷ lệ"},
  "附带区域文字（截图中的文字数据）": {en:"Include region text (screenshot OCR data)", vi:"Kèm chữ vùng (dữ liệu OCR ảnh chụp)"},
  "隐藏批注与位移箭头": {en:"Hide notes and move arrows", vi:"Ẩn ghi chú và mũi tên di chuyển"},
  "隐藏批注标记": {en:"Hide note markers", vi:"Ẩn đánh dấu ghi chú"},
  "页面": {en:"Page", vi:"Trang"},
  "页面 ": {en:"Page ", vi:"Trang "},
  "页面 1": {en:"Page 1", vi:"Trang 1"},
  "页面名称": {en:"Page name", vi:"Tên trang"},
  "顶栏「缩小 / 放大」缩放画布，「适应画布」让整张图可见。组件布局按钮可输入准确的位置和尺寸。": {en:"Toolbar zoom out/in scales the canvas; Fit shows the whole image. Layout accepts exact position and size.", vi:"Thanh công cụ thu/phóng khung; Vừa khung hiện cả ảnh. Bố cục nhập vị trí và kích thước chính xác."},
  "项目位移与组件布局不一致": {en:"Project moves do not match layout", vi:"Di chuyển dự án không khớp bố cục"},
  "项目位移引用无效": {en:"Invalid project move reference", vi:"Tham chiếu di chuyển dự án không hợp lệ"},
  "项目位移数量无效": {en:"Invalid project move count", vi:"Số di chuyển dự án không hợp lệ"},
  "项目位移格式无效": {en:"Invalid project move format", vi:"Định dạng di chuyển dự án không hợp lệ"},
  "项目区域坐标无效": {en:"Invalid project region coordinates", vi:"Tọa độ vùng dự án không hợp lệ"},
  "项目多选组件引用无效": {en:"Invalid multi-select component reference", vi:"Tham chiếu chọn nhiều thành phần không hợp lệ"},
  "项目引用了不存在的组件": {en:"Project references missing component", vi:"Dự án tham chiếu thành phần không tồn tại"},
  "项目必须包含本地内嵌图片": {en:"Project must include locally embedded images", vi:"Dự án phải có ảnh nhúng cục bộ"},
  "项目批注数量无效": {en:"Invalid project note count", vi:"Số ghi chú dự án không hợp lệ"},
  "项目批注格式无效": {en:"Invalid project note format", vi:"Định dạng ghi chú dự án không hợp lệ"},
  "项目时间点无效": {en:"Invalid project timestamp", vi:"Mốc thời gian dự án không hợp lệ"},
  "项目格式无效": {en:"Invalid project format", vi:"Định dạng dự án không hợp lệ"},
  "项目点坐标越界": {en:"Project point coordinates out of bounds", vi:"Tọa độ điểm dự án vượt giới hạn"},
  "项目画面尺寸不匹配": {en:"Project frame size mismatch", vi:"Kích thước khung dự án không khớp"},
  "项目画面编号无效": {en:"Invalid project frame index", vi:"Số khung dự án không hợp lệ"},
  "项目类型无效": {en:"Invalid project type", vi:"Loại dự án không hợp lệ"},
  "项目过大，最多支持 ": {en:"Project too large; max ", vi:"Dự án quá lớn; tối đa "},
  "预览图尺寸无效": {en:"Invalid preview image size", vi:"Kích thước ảnh xem trước không hợp lệ"},
  "预览图必须是与文件名匹配的 PNG 或 JPEG": {en:"Preview must be PNG or JPEG matching the file name", vi:"Ảnh xem trước phải là PNG hoặc JPEG khớp tên tệp"},
  "预览已折叠图片编码；文件交付无损保留完整原图；复制 JSON 内容按独立选项处理。": {en:"Preview collapses image data; files keep full originals; copy JSON uses its own image option.", vi:"Xem trước thu gọn mã ảnh; tệp giữ ảnh gốc đầy đủ; sao chép JSON theo tùy chọn riêng."},
  "高": {en:"Height", vi:"Cao"},
  "默认不携带原图信息": {en:"Default: no embedded images", vi:"Mặc định: không kèm ảnh gốc"},
  "（图片 ": {en:"(Image ", vi:"(Ảnh "},
  "，或打开反馈 ZIP": {en:", or open feedback ZIP", vi:", hoặc mở ZIP phản hồi"},
  "，或打开完整反馈 ZIP": {en:", or open full feedback ZIP", vi:", hoặc mở ZIP phản hồi đầy đủ"},
  "＋": {en:"+", vi:"+"},
  "Agent 继续": {en:"Agent continues", vi:"Agent tiếp tục"},
  "把修改意见说清楚": {en:"Say clearly what should change", vi:"Nói rõ cần thay đổi gì"},
  "保持当前页面，先保存项目和 JSON 留底，再点击「重试保存」（或「反馈」）。不要把尚未保存的内容当作已反馈。": {en:"Keep this page open, save project and JSON as backup, then click \"Retry save\" (or Feedback). Do not treat unsaved work as submitted.", vi:"Giữ trang này, lưu dự án và JSON dự phòng, rồi bấm \"Thử lưu lại\" (hoặc Phản hồi). Đừng coi nội dung chưa lưu là đã gửi."},
  "保留原图或批注帧、布局与可编辑状态。顶栏保存菜单选「保存项目」后点击主按钮，或点击左下「更多工具」里的「保存项目」备份。下次通过「打开」继续编辑；视频继续播放需重新选择源视频。": {en:"Keeps originals or note frames, layout, and editable state. Pick \"Save project\" in the save menu then the main button, or use Save project under More tools. Re-open via Open; for video, re-link source video to play.", vi:"Giữ ảnh gốc hoặc khung ghi chú, bố cục và trạng thái chỉnh sửa. Chọn \"Lưu dự án\" trong menu lưu rồi nút chính, hoặc Lưu dự án trong Thêm công cụ. Mở lại bằng Mở; video cần chọn lại nguồn để phát."},
  "常用快捷键": {en:"Common shortcuts", vi:"Phím tắt thường dùng"},
  "当前处于 Agent 批注会话。完成后点击右上角「反馈」，再回对话查看处理结果。": {en:"Agent annotation session. When done, click Feedback (top right), then return to the chat for results.", vi:"Phiên ghi chú Agent. Xong bấm Phản hồi (góc phải), rồi về hội thoại xem kết quả."},
  "当前会话或图片加载失败。先查看「遇到问题」，请 Agent 重开原会话。": {en:"Session or image failed to load. See Troubleshooting; ask Agent to reopen the same session.", vi:"Phiên hoặc ảnh tải lỗi. Xem Xử lý sự cố; nhờ Agent mở lại cùng phiên."},
  "当前连接不可用。先保存项目和 JSON，再回到原对话恢复会话。": {en:"Connection unavailable. Save project and JSON, then return to the chat to restore the session.", vi:"Kết nối không dùng được. Lưu dự án và JSON, rồi về hội thoại khôi phục phiên."},
  "当前宿主无法自动保存反馈。完成批注后，保存 JSON 文件或复制 JSON 内容，回到原对话交给 Agent。": {en:"This host cannot auto-save feedback. After annotating, save JSON or copy JSON content and hand it to Agent in the chat.", vi:"Host này không tự lưu phản hồi. Sau khi ghi chú, lưu JSON hoặc sao chép JSON và giao cho Agent trong hội thoại."},
  "当前是本地编辑。保存 JSON 文件或复制 JSON 内容，再交给 Agent。": {en:"Local editing. Save JSON or copy JSON content, then give it to Agent.", vi:"Đang chỉnh cục bộ. Lưu JSON hoặc sao chép JSON, rồi giao cho Agent."},
  "点「重试发送」；它只重发消息，不重复提交批注。宿主不支持回传时，复制反馈路径，或保存 JSON 手动交给 Agent。": {en:"Click Retry send — resends the message only, not duplicate notes. If the host cannot echo back, copy the feedback path or save JSON for Agent manually.", vi:"Bấm Thử gửi lại — chỉ gửi lại tin nhắn, không nộp trùng ghi chú. Host không hỗ trợ phản hồi thì sao chép đường dẫn hoặc lưu JSON cho Agent."},
  "点了反馈，Agent 没有继续": {en:"Feedback sent but Agent did not continue", vi:"Đã gửi phản hồi nhưng Agent chưa tiếp tục"},
  "反馈 / 导出": {en:"Feedback / export", vi:"Phản hồi / xuất"},
  "反馈或保存 JSON": {en:"Feedback or save JSON", vi:"Phản hồi hoặc lưu JSON"},
  "反馈已经保存。回到对话说「继续」，让 Agent 读取这次反馈。": {en:"Feedback saved. In the chat say \"continue\" so Agent reads this feedback.", vi:"Đã lưu phản hồi. Trong hội thoại nói \"tiếp tục\" để Agent đọc phản hồi này."},
  "反馈已保存，正在发送到对话。请等待结果；发送失败时可只重试发送。": {en:"Feedback saved; sending to the chat. Wait for the result; on failure you can retry send only.", vi:"Đã lưu phản hồi; đang gửi vào hội thoại. Chờ kết quả; lỗi thì chỉ thử gửi lại."},
  "反馈已保存，但消息没有确认送达。点「重试发送」，或把 JSON 手动交给 Agent。": {en:"Feedback saved but delivery not confirmed. Click Retry send or hand JSON to Agent manually.", vi:"Đã lưu phản hồi nhưng chưa xác nhận gửi. Bấm Thử gửi lại hoặc giao JSON cho Agent thủ công."},
  "反馈已保存，当前宿主无法发送消息。复制反馈路径或保存 JSON，回到原对话交给 Agent 并说「继续」。": {en:"Feedback saved; this host cannot send messages. Copy the path or save JSON, return to the chat, hand to Agent, and say \"continue\".", vi:"Đã lưu phản hồi; host không gửi tin được. Sao chép đường dẫn hoặc lưu JSON, về hội thoại giao Agent và nói \"tiếp tục\"."},
  "给 Agent 读取的修改意见、坐标与位移。展开顶栏保存按钮，选择「复制 JSON 与图片」「复制 JSON 内容」「保存项目」或「查看 JSON 文件」；选择只记住方式，不会复制、下载或打开窗口。点击主保存按钮才执行，以后保留你上次的选择。": {en:"Notes, coordinates, and moves for Agent. Open the save menu and pick copy JSON+images, copy JSON, save project, or view JSON — that only remembers the action until you click the main save button.", vi:"Ý kiến, tọa độ và di chuyển cho Agent. Mở menu lưu và chọn sao chép JSON+ảnh, sao chép JSON, lưu dự án hoặc xem JSON — chỉ ghi nhớ thao tác cho đến khi bấm nút lưu chính."},
  "画面批注": {en:"Image notes", vi:"Ghi chú ảnh"},
  "回到对话查看修改结果": {en:"Return to the chat for results", vi:"Về hội thoại xem kết quả chỉnh sửa"},
  "回到原对话说「继续，读取 EditHere 的反馈」。仍无结果，就上传 JSON 文件或粘贴 JSON 内容；没包含图片时，带上原图。": {en:"In the chat say \"continue, read EditHere feedback\". If still stuck, upload JSON or paste JSON; include originals if images were omitted.", vi:"Trong hội thoại nói \"tiếp tục, đọc phản hồi EditHere\". Vẫn không được thì tải JSON hoặc dán JSON; thiếu ảnh thì gửi kèm ảnh gốc."},
  "交给 Agent": {en:"Hand to Agent", vi:"Giao cho Agent"},
  "连接断开，或界面需要重开": {en:"Disconnected or UI must reopen", vi:"Mất kết nối hoặc cần mở lại giao diện"},
  "精确指出一个位置": {en:"Point to an exact spot", vi:"Chỉ đúng một vị trí"},
  "默认将 JSON 与原图作为配套文件交付；浏览器不能复制文件时下载 ZIP。勾选「原图嵌入 JSON」后可用单文件交付，完整保留原图编码与像素。「复制 JSON 内容」默认不携带原图信息，旁边的「⋮」可切换携带原图并记住选择；复制文字与文件的选项互不影响。": {en:"Deliver JSON and originals as paired files; ZIP downloads when the browser cannot copy files. Embed originals in JSON for a single file. Copy JSON defaults to no images; ⋮ toggles embedded images independently of file copy.", vi:"Giao JSON và ảnh gốc kèm nhau; tải ZIP khi trình duyệt không sao chép tệp được. Nhúng ảnh gốc trong JSON để một tệp. Sao chép JSON mặc định không ảnh; ⋮ bật/tắt ảnh độc lập với sao chép tệp."},
  "请 Agent 确认原图存在、非空，并重开同一会话。只看到工具调用时，展开工具卡片；宿主支持时，可点击「在标签页中打开」移到右侧。": {en:"Ask Agent to confirm originals exist and reopen the same session. If you only see tool calls, expand the card; open in a side tab when the host allows.", vi:"Nhờ Agent xác nhận ảnh gốc tồn tại và mở lại cùng phiên. Chỉ thấy lời gọi công cụ thì mở thẻ; host hỗ trợ thì mở tab bên cạnh."},
  "批注与位移": {en:"Notes and moves", vi:"Ghi chú và di chuyển"},
  "平移画布": {en:"Pan canvas", vi:"Di chuyển khung vẽ"},
  "项目文件": {en:"Project file", vi:"Tệp dự án"},
  "缩放选中组件": {en:"Resize selected component", vi:"Đổi kích thước thành phần đã chọn"},
  "宿主已接收反馈消息。回到对话查看 Agent 的回复；没有继续时，发送「继续」。": {en:"Host received the feedback message. Check Agent's reply; if idle, send \"continue\".", vi:"Host đã nhận tin phản hồi. Xem phản hồi Agent; nếu im lặng gửi \"tiếp tục\"."},
  "提供失败提示、当前按钮文字和你导出的 JSON。没有确认图片已加载、反馈已保存或消息已送达，就继续按相应步骤恢复。": {en:"Give the error text, button labels, and exported JSON. Until images load, feedback saves, and messages deliver, keep following the matching recovery step.", vi:"Cung cấp thông báo lỗi, nhãn nút và JSON xuất. Chưa chắc ảnh đã tải, phản hồi đã lưu hoặc tin đã gửi thì tiếp tục bước khôi phục tương ứng."},
  "提示保存失败，或一直没保存成功": {en:"Save failed or never succeeded", vi:"Lưu thất bại hoặc chưa lưu được"},
  "图片、视频可直接导入；系统截图与 OCR 使用桌面 EditHere，Agent 也可先截图再传入。": {en:"Import images and video directly; system capture and OCR use desktop EditHere — Agent can capture first too.", vi:"Nhập ảnh và video trực tiếp; chụp hệ thống và OCR dùng EditHere desktop — Agent cũng có thể chụp trước."},
  "图片空白、未加载，或只看到工具调用": {en:"Blank image, not loaded, or only tool calls visible", vi:"Ảnh trống, chưa tải, hoặc chỉ thấy lời gọi công cụ"},
  "图片怎么交付？": {en:"How to deliver images?", vi:"Giao ảnh thế nào?"},
  "图片正在载入，等画面完整显示后再批注。": {en:"Image loading — wait for the full frame before annotating.", vi:"Ảnh đang tải — chờ hiển thị đủ trước khi ghi chú."},
  "先保存项目并导出 JSON，保留尚未送达的修改。让 Agent 重新打开原批注会话，恢复已保存草稿；不要直接新建会话覆盖这次意见。": {en:"Save project and export JSON for undelivered edits. Have Agent reopen the annotation session and restore drafts — do not start a new session that overwrites this work.", vi:"Lưu dự án và xuất JSON cho chỉnh sửa chưa gửi. Nhờ Agent mở lại phiên ghi chú và khôi phục nháp — đừng tạo phiên mới ghi đè."},
  "先看反馈按钮和提示，再按对应情况处理。": {en:"Read the feedback button and hints first, then follow the matching case.", vi:"Đọc nút phản hồi và gợi ý trước, rồi làm theo trường hợp tương ứng."},
  "显示「已保存」只代表反馈落盘；显示「已发送」代表宿主接收消息。Agent 是否已继续，以对话中的回复和修改结果为准。": {en:"\"Saved\" means written to disk; \"Sent\" means the host got the message. Whether Agent continued depends on the chat reply and edits.", vi:"\"Đã lưu\" là ghi đĩa; \"Đã gửi\" là host nhận tin. Agent đã tiếp tục hay chưa xem phản hồi và chỉnh sửa trong hội thoại."},
  "写要求，标出目标位置": {en:"State requirements and mark targets", vi:"Nêu yêu cầu và đánh dấu vị trí"},
  "需要让 Agent 排查时": {en:"When Agent must investigate", vi:"Khi cần Agent xử lý sự cố"},
  "已经保存，但消息发送失败": {en:"Saved but message send failed", vi:"Đã lưu nhưng gửi tin thất bại"},
  "移动后，补充原因": {en:"After a move, explain why", vi:"Sau khi di chuyển, giải thích lý do"},
  "遇到问题": {en:"Troubleshooting", vi:"Xử lý sự cố"},
  "直接保存项目": {en:"Save project directly", vi:"Lưu dự án trực tiếp"},
  "放入画面": {en:"Add to canvas", vi:"Đưa vào khung vẽ"},
  "导入，或让 Agent 传图": {en:"Import, or have Agent send images", vi:"Nhập, hoặc nhờ Agent gửi ảnh"},
  "发送到对话，或手动交付": {en:"Send to the chat or deliver manually", vi:"Gửi vào hội thoại hoặc giao thủ công"},
  "看全图，也看细节": {en:"See the whole image and the details", vi:"Xem cả ảnh và chi tiết"},
  "开启「大爆炸」，在已有组件内也能拖框切分。选中自动框或手动切片，点「取消选框」或按 Delete 去掉框。已移动或缩放的内容会复位，原图和文字批注保留。拖动组件或用八个控制点自由拉伸。按住 Shift 或勾选「锁定比例」可等比缩放。点击箭头写说明，在组件布局里可复位选中组件或全部复位。": {en:"With Explode, slice inside components. Pick auto or manual regions; Cancel selection or Delete clears a box. Moves rescale back; originals and text notes stay. Drag or resize with eight handles; Shift or Lock ratio keeps proportion. Click arrows for notes; reset selection or all in layout.", vi:"Với Nổ lớn, cắt trong thành phần. Chọn vùng tự động hoặc thủ công; Hủy khung hoặc Delete xóa khung. Di chuyển được đặt lại; ảnh gốc và ghi chú chữ giữ nguyên. Kéo hoặc kéo 8 nút; Shift hoặc Khóa tỷ lệ giữ tỷ lệ. Bấm mũi tên để ghi chú; đặt lại trong bố cục."},
  "框选图片中的区域，添加一条文字批注": {en:"Select a region on the image and add a text note", vi:"Khoanh vùng trên ảnh và thêm ghi chú chữ"},
  "在图片中点击一个位置并添加文字，编号标记指向这个位置": {en:"Click a spot, add text; the numbered pin marks it", vi:"Nhấp một điểm, thêm chữ; ghim đánh số chỉ vị trí"},
  "组件从左侧移动到右侧，位移箭头连接原位置与目标位置，点击箭头可添加文字": {en:"Component moves left to right; arrow links old and new positions — click the arrow to annotate", vi:"Thành phần chuyển trái sang phải; mũi tên nối vị trí cũ và mới — bấm mũi tên để ghi chú"},
  "用「智能」单击选块写批注，滚轮切换选块大小。用「智能」或「框」拖出区域，默认添加批注，开启「大爆炸」后则切出可移动的组件。用「选择」拖动批注框或八个控制点，按住 Shift 保持比例。": {en:"Smart: click a block to annotate; scroll changes block level. Smart or Rect drags a region — annotates by default, or slices movable parts with Explode. Select drags notes or handles; Shift keeps ratio.", vi:"Thông minh: nhấp khối để ghi chú; cuộn đổi mức khối. Thông minh hoặc Khung kéo vùng — mặc định ghi chú, hoặc tách phần di chuyển với Nổ lớn. Chọn kéo ghi chú hoặc nút; Shift giữ tỷ lệ."},
  "顶栏「缩小 / 放大」缩放画布，「适应画布」让整张图可见。组件布局按钮可输入准确的位置和尺寸。": {en:"Toolbar zoom out/in scales the canvas; Fit shows the whole image. Layout inputs exact position and size.", vi:"Thanh công cụ thu/phóng đổi khung vẽ; Vừa khung hiện cả ảnh. Bố cục nhập vị trí và kích thước chính xác."},
  "「更多工具」里的「复制带批注图片」可粘贴到其他应用，图片剪贴板不可用时会下载 PNG。下载的反馈文件和复制的 JSON 内容包含相同的修改意见。重新导入可打开反馈 ZIP，或同时选择 JSON 与配套图片；校验值不一致的图片不会用于恢复批注。把文件交给 Agent，并说明「按照这些批注修改」。": {en:"More tools → Copy annotated image pastes elsewhere or downloads PNG if the clipboard blocks images. Downloads and copied JSON share the same notes. Re-import via feedback ZIP or JSON plus images; mismatched checksums skip restore. Hand files to Agent with \"apply these notes\".", vi:"Thêm công cụ → Sao chép ảnh có ghi chú dán chỗ khác hoặc tải PNG nếu clipboard chặn ảnh. Tệp tải và JSON sao chép cùng ghi chú. Nhập lại bằng ZIP phản hồi hoặc JSON kèm ảnh; sai checksum không khôi phục. Giao tệp cho Agent kèm \"sửa theo ghi chú\"."}
  };
  const PATTERNS = [
    {re:new RegExp("^收到新截图：(.+)$"), en:"New screenshots: $1", vi:"Ảnh mới: $1"},
    {re:new RegExp("^(.+) · (\\d+) 条意见( · .*)?$"), en:"$1 · $2 notes$3", vi:"$1 · $2 ghi chú$3"},
    {re:new RegExp("^(\\d+) 条意见$"), en:"$1 notes", vi:"$1 ghi chú"},
    {re:new RegExp("^批注 (\\d+)：(.+)$"), en:"Note $1: $2", vi:"Ghi chú $1: $2"},
    {re:new RegExp("^页面 (\\d+)$"), en:"Page $1", vi:"Trang $1"},
    {re:new RegExp("^(\\d+) 个页面 · 第 (\\d+) 页：(.+) · (\\d+) × (\\d+)$"), en:"$1 pages · Page $2: $3 · $4 × $5", vi:"$1 trang · Trang $2: $3 · $4 × $5"},
    {re:new RegExp("^(\\d+) 个页面$"), en:"$1 pages", vi:"$1 trang"},
    {re:new RegExp("^(\\d+) 个页面已加入组图$"), en:"$1 pages added to the set", vi:"Đã thêm $1 trang vào bộ"},
    {re:new RegExp("^(\\d+) 个组件$"), en:"$1 components", vi:"$1 thành phần"},
    {re:new RegExp("^(\\d+) 个组件 · "), en:"$1 components · ", vi:"$1 thành phần · "},
    {re:new RegExp("^点 \\((\\d+), (\\d+)\\)$"), en:"Point ($1, $2)", vi:"Điểm ($1, $2)"},
    {re:new RegExp("^\\((\\d+), (\\d+)\\) · (\\d+) × (\\d+)$"), en:"($1, $2) · $3 × $4", vi:"($1, $2) · $3 × $4"},
    {re:new RegExp("^整 (\\d+)$"), en:"Set $1", vi:"Cả bộ $1"},
    {re:new RegExp("^编辑批注 (\\d+)$"), en:"Edit note $1", vi:"Sửa ghi chú $1"},
    {re:new RegExp("^删除批注 (\\d+)$"), en:"Delete note $1", vi:"Xóa ghi chú $1"},
    {re:new RegExp("^编辑整组意见 (\\d+)$"), en:"Edit set note $1", vi:"Sửa ý kiến cả bộ $1"},
    {re:new RegExp("^删除整组意见 (\\d+)$"), en:"Delete set note $1", vi:"Xóa ý kiến cả bộ $1"},
    {re:new RegExp("^批注 (\\d+)$"), en:"Note $1", vi:"Ghi chú $1"},
    {re:new RegExp("^Sent to team as #(\\d+) — (\\d+) notes$"), en:"Sent to team as #$1 — $2 notes", vi:"Đã gửi nhóm #$1 — $2 ghi chú"},
    {re:new RegExp("^路径已复制：(.+)$"), en:"Path copied: $1", vi:"Đã sao chép đường dẫn: $1"},
    {re:new RegExp("^反馈路径：(.+)$"), en:"Feedback path: $1", vi:"Đường dẫn phản hồi: $1"},
    {re:new RegExp("^(\\d+) / (\\d+) · 滚轮切换$"), en:"$1 / $2 · scroll to switch", vi:"$1 / $2 · cuộn để chuyển"},
    {re:new RegExp("^已创建组图：(.+)$"), en:"Page set created: $1", vi:"Đã tạo bộ trang: $1"},
    {re:new RegExp("^组图已恢复：(\\d+) 个页面$"), en:"Page set restored: $1 pages", vi:"Đã khôi phục bộ: $1 trang"},
    {re:new RegExp("^从组图中删除「(.+)」\\?$"), en:"Remove “$1” from the set?", vi:"Xóa “$1” khỏi bộ?"},
    {re:new RegExp("^项目过大，最多支持 (\\d+) MiB$"), en:"Project too large; max $1 MiB", vi:"Dự án quá lớn; tối đa $1 MiB"},
    {re:new RegExp("^截屏 (.+)$"), en:"Capture $1", vi:"Chụp màn hình $1"},
    {re:new RegExp("^手动区域 (\\d+)$"), en:"Manual region $1", vi:"Vùng thủ công $1"},
    {re:new RegExp("^检测区域 (\\d+)$"), en:"Detected region $1", vi:"Vùng phát hiện $1"},
    {re:new RegExp("^（图片 (\\d+)）$"), en:"(Image $1)", vi:"(Ảnh $1)"},
    {re:new RegExp("^（图片 (.+)）$"), en:"(Image $1)", vi:"(Ảnh $1)"},
    {re:new RegExp("^(\\d+) / (\\d+) 个页面 · $"), en:"$1 / $2 pages · ", vi:"$1 / $2 trang · "},
    {re:new RegExp("^复制 JSON 与图片 \\(Ctrl / ⌘ \\+ S\\)$"), en:"Copy JSON and images (Ctrl / ⌘ + S)", vi:"Sao chép JSON và ảnh (Ctrl / ⌘ + S)"},
    {re:new RegExp("^复制 JSON 内容 \\(Ctrl / ⌘ \\+ S\\)$"), en:"Copy JSON content (Ctrl / ⌘ + S)", vi:"Sao chép nội dung JSON (Ctrl / ⌘ + S)"},
    {re:new RegExp("^保存项目 \\(Ctrl / ⌘ \\+ S\\)$"), en:"Save project (Ctrl / ⌘ + S)", vi:"Lưu dự án (Ctrl / ⌘ + S)"},
    {re:new RegExp("^查看 JSON 文件 \\(Ctrl / ⌘ \\+ S\\)$"), en:"View JSON file (Ctrl / ⌘ + S)", vi:"Xem tệp JSON (Ctrl / ⌘ + S)"},
    {re:new RegExp("^复制 JSON 文本（携带原图信息） \\(Ctrl / ⌘ \\+ S\\)$"), en:"Copy JSON text (with embedded images) (Ctrl / ⌘ + S)", vi:"Sao chép JSON (kèm ảnh gốc) (Ctrl / ⌘ + S)"},
    {re:new RegExp("^复制 JSON 文本（默认不携带原图信息） \\(Ctrl / ⌘ \\+ S\\)$"), en:"Copy JSON (no images by default) (Ctrl / ⌘ + S)", vi:"Sao chép JSON (mặc định không ảnh gốc) (Ctrl / ⌘ + S)"}
  ];
  const ATTR_NAMES = ['title', 'aria-label', 'placeholder', 'alt', 'value', 'content'];
  const LS_LANG = 'edithere-team-lang';
  const BRAND_SAME = new Set(['EditHere', 'EditHere Web', 'Agent', 'JSON', 'PNG', 'JPG', 'WebP', 'MP4', 'WebM', 'ZIP', 'DSH', 'Ctrl', 'MiB', 'OCR', 'H.264', 'WebM', 'Video', 'V', 'H', 'B', 'P', 'R', 'C', 'Delete', 'Esc', 'Shift', '+']);
  const SKIP_SELECTORS = [
    '.notes', '.note-card', '.note-card p', '.group-note', '.group-note p',
    '#json-preview', '#note-text', '#group-note-text',
    '#recognized-text', '.recognized-text span', '#pages-editor input',
    '#page-description', '#media-name', '.page-title', '#set-name'
  ];

  let lang = (() => {
    try {
      const saved = localStorage.getItem(LS_LANG);
      if (saved === 'en' || saved === 'vi') return saved;
    } catch { /* private mode */ }
    return /^vi/i.test(navigator.language) ? 'vi' : 'en';
  })();

  const originalText = new WeakMap();
  const originalAttr = new WeakMap();
  let applying = false;

  function patternHit(zh) {
    for (const entry of PATTERNS) {
      const m = zh.match(entry.re);
      if (m) {
        let en = entry.en;
        let vi = entry.vi;
        for (let i = 1; i < m.length; i++) {
          en = en.split('$' + i).join(m[i]);
          vi = vi.split('$' + i).join(m[i]);
        }
        return {en, vi};
      }
    }
    return null;
  }

  let dictKeysSorted;
  function dictKeysByLength() {
    if (!dictKeysSorted) dictKeysSorted = Object.keys(DICT).filter((k) => k.length >= 2).sort((a, b) => b.length - a.length);
    return dictKeysSorted;
  }

  function replaceFragments(text) {
    let result = text;
    for (const key of dictKeysByLength()) {
      if (!result.includes(key)) continue;
      const rep = lang === 'vi' ? DICT[key].vi : DICT[key].en;
      result = result.split(key).join(rep);
    }
    return result;
  }

  function translate(zh) {
    if (!zh) return zh;
    const trimmed = zh.trim();
    const exact = DICT[trimmed] || DICT[zh];
    if (exact) return lang === 'vi' ? exact.vi : exact.en;
    if (!/[\u4e00-\u9fff]/.test(zh)) return zh;
    let pair = patternHit(trimmed) || patternHit(zh);
    if (pair) return lang === 'vi' ? pair.vi : pair.en;
    const mShortcut = zh.match(/^(.+) \(Ctrl \/ ⌘ \+ S\)$/);
    if (mShortcut) {
      const inner = translate(mShortcut[1]);
      if (inner !== mShortcut[1]) return inner + ' (Ctrl / ⌘ + S)';
    }
    const mValidation = zh.match(/^(.*)批注 (\d+)：([\s\S]+)$/);
    if (mValidation) {
      const loc = mValidation[1] ? translate(mValidation[1]) : '';
      const msg = translate(mValidation[3]);
      const noteWord = lang === 'vi' ? 'Ghi chú' : 'Note';
      if (msg !== mValidation[3] || loc !== mValidation[1]) return loc + noteWord + ' ' + mValidation[2] + ': ' + msg;
    }
    let result = replaceFragments(zh);
    if (!/[\u4e00-\u9fff]/.test(result)) return result;
    pair = patternHit(result.trim()) || patternHit(result);
    if (pair) return lang === 'vi' ? pair.vi : pair.en;
    result = replaceFragments(result);
    return /[\u4e00-\u9fff]/.test(result) ? zh : result;
  }

  const TRANSLATIONS_BRIDGE = {
    'Send to team': {en: 'Send to team', vi: 'Gửi cho nhóm'},
    'Download desktop app': {en: 'Download desktop app', vi: 'Tải ứng dụng máy tính'},
    'Team build · modified by WilliamTrung': {en: 'Team build · modified by WilliamTrung', vi: 'Bản nhóm · chỉnh sửa bởi WilliamTrung'},
    'Modified version of EditHere by Inginnng — not an official release': {en: 'Modified version of EditHere by Inginnng — not an official release', vi: 'Bản chỉnh sửa từ EditHere của Inginnng — không phải bản chính thức'},
    'Team hub request failed': {en: 'Team hub request failed', vi: 'Yêu cầu hub nhóm thất bại'},
    'Team hub timed out — your edits are still saved locally.': {
      en: 'Team hub timed out — your edits are still saved locally.',
      vi: 'Hub nhóm hết thời gian — chỉnh sửa vẫn được lưu cục bộ.',
    },
    'Close the note you are editing before sending.': {
      en: 'Close the note you are editing before sending.',
      vi: 'Đóng ghi chú đang sửa trước khi gửi.',
    },
    'Video feedback: use Export instead': {
      en: 'Video feedback: use Export instead',
      vi: 'Phản hồi video: dùng Xuất phản hồi',
    },
    'Edit your name and submission details': {
      en: 'Edit your name and submission details',
      vi: 'Sửa tên và thông tin gửi',
    },
    'Name': {en: 'Name', vi: 'Tên'},
    'Title': {en: 'Title', vi: 'Tiêu đề'},
    'Page URL': {en: 'Page URL', vi: 'URL trang'},
    'Save': {en: 'Save', vi: 'Lưu'},
    'Cancel': {en: 'Cancel', vi: 'Hủy'},
    'name': {en: 'name', vi: 'tên'},
    'Send annotated feedback to the team hub': {
      en: 'Send annotated feedback to the team hub',
      vi: 'Gửi phản hồi có ghi chú lên hub nhóm',
    },
    'Sent to team as #{id} — {count} notes': {
      en: 'Sent to team as #{id} — {count} notes',
      vi: 'Đã gửi nhóm #{id} — {count} ghi chú',
    },
    Project: {en: 'Project', vi: 'Dự án'},
    Screen: {en: 'Screen', vi: 'Màn hình'},
    Send: {en: 'Send', vi: 'Gửi'},
    'Select a project': {en: 'Select a project', vi: 'Chọn dự án'},
  };

  function t(key) {
    const pair = DICT[key] || TRANSLATIONS_BRIDGE[key];
    if (pair) return lang === 'vi' ? pair.vi : pair.en;
    return translate(key);
  }

  function shouldSkipText(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.matches('script, style, noscript')) return true;
    if (node.closest('script, style, noscript')) return true;
    if (node.matches('textarea, input:not([type=button]):not([type=submit]):not([type=range]), [contenteditable="true"]')) return true;
    // App-generated default names ("组图", "组图 组图") are not user content: translate them.
    if (/^\s*组图(\s+组图)*\s*$/.test(node.textContent || '')) return false;
    for (const sel of SKIP_SELECTORS) if (node.closest(sel)) return true;
    return false;
  }

  function shouldSkipAttr(node, name) {
    if (!node || node.nodeType !== 1) return false;
    if (name === 'placeholder') return false;
    if (name === 'aria-label' || name === 'title' || name === 'alt') return false;
    if (name === 'content' && node.matches('meta[name="description"], meta[property="og:description"]')) return false;
    if (name === 'value' && node.matches('button, input[type=button], input[type=submit]')) return false;
    if (name === 'value' || name === 'content') return true;
    return shouldSkipText(node);
  }

  function rememberText(node, value) {
    if (!originalText.has(node)) originalText.set(node, value);
  }

  function rememberAttr(node, name, value) {
    let bag = originalAttr.get(node);
    if (!bag) {
      bag = {};
      originalAttr.set(node, bag);
    }
    if (!(name in bag)) bag[name] = value;
  }

  function applyText(node) {
    if (shouldSkipText(node) || !node.textContent) return;
    const raw = node.textContent;
    if (!(DICT[raw.trim()] || /[\u4e00-\u9fff]/.test(raw))) return;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    const core = raw.trim();
    if (!core) return;
    rememberText(node, raw);
    const out = translate(core);
    if (out !== core) node.textContent = lead + out + trail;
  }

  function applyAttr(node, name) {
    if (shouldSkipAttr(node, name) || !node.hasAttribute(name)) return;
    const raw = node.getAttribute(name);
    if (!raw || !/[\u4e00-\u9fff]/.test(raw)) return;
    rememberAttr(node, name, raw);
    const out = translate(raw);
    if (out !== raw) node.setAttribute(name, out);
  }

  function walk(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const t = n.textContent;
        if (!t) return NodeFilter.FILTER_REJECT;
        if (!(DICT[t.trim()] || /[\u4e00-\u9fff]/.test(t))) return NodeFilter.FILTER_REJECT;
        if (shouldSkipText(n.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = walker.nextNode())) {
      const parent = n.parentElement;
      if (!parent) continue;
      const raw = n.textContent;
      rememberText(n, raw);
      const lead = raw.match(/^\s*/)[0];
      const trail = raw.match(/\s*$/)[0];
      const core = raw.trim();
      if (!core) continue;
      const out = translate(core);
      if (out !== core) n.textContent = lead + out + trail;
    }
    if (root.nodeType === 1) {
      const attrSel = ATTR_NAMES.map((a) => `[${a}]`).join(',');
      const nodes = new Set([root]);
      if (attrSel) for (const el of root.querySelectorAll(attrSel)) nodes.add(el);
      for (const el of root.querySelectorAll('button, input[type=button], input[type=submit], option')) nodes.add(el);
      for (const el of nodes) for (const name of ATTR_NAMES) applyAttr(el, name);
    }
  }

  let pseudoStyleEl;

  function applyPseudoContentFixes() {
    const text = translate('暂无批注帧');
    const css = `#frame-list:empty:after{content:'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}' !important;}`;
    if (!pseudoStyleEl) {
      pseudoStyleEl = document.createElement('style');
      pseudoStyleEl.setAttribute('data-team-i18n-pseudo', '');
      document.head.append(pseudoStyleEl);
    }
    pseudoStyleEl.textContent = css;
  }

  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      document.documentElement.lang = lang;
      walk(document.head);
      walk(document.body);
      applyPseudoContentFixes();
      if (document.title && /[\u4e00-\u9fff]/.test(document.title)) {
        const base = originalText.get(document.head) || document.title;
        document.title = translate(base);
      }
    } finally {
      applying = false;
    }
  }

  function setLang(next) {
    if (next !== 'en' && next !== 'vi') return;
    lang = next;
    try { localStorage.setItem(LS_LANG, lang); } catch { /* noop */ }
    applyAll();
    const btn = document.getElementById('team-lang-switch');
    if (btn) btn.textContent = lang === 'en' ? 'EN | VI' : 'VI | EN';
  }

  function mountSwitcher() {
    if (document.getElementById('team-lang-switch')) return;
    const tools = document.querySelector('.tools');
    if (!tools) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'team-lang-switch';
    btn.className = 'button subtle';
    btn.style.marginLeft = '0.35rem';
    btn.textContent = lang === 'en' ? 'EN | VI' : 'VI | EN';
    btn.title = 'Language / Ngôn ngữ';
    btn.setAttribute('aria-label', 'Language / Ngôn ngữ');
    btn.addEventListener('click', () => setLang(lang === 'en' ? 'vi' : 'en'));
    tools.append(btn);
  }

  const observer = new MutationObserver((records) => {
    if (applying) return;
    for (const record of records) {
      if (record.type === 'characterData' && record.target.parentElement && !shouldSkipText(record.target.parentElement)) {
        applyText(record.target.parentElement);
      } else if (record.type === 'attributes' && record.target.nodeType === 1 && ATTR_NAMES.includes(record.attributeName)) {
        applyAttr(record.target, record.attributeName);
      } else if (record.type === 'childList') {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) walk(node);
          else if (node.nodeType === 3 && node.parentElement) applyText(node.parentElement);
        }
      }
    }
  });

  function hookDialogs() {
    if (typeof globalThis.alert === 'function') {
      const orig = globalThis.alert.bind(globalThis);
      globalThis.alert = (msg) => orig(translate(String(msg ?? '')));
    }
    if (typeof globalThis.confirm === 'function') {
      const orig = globalThis.confirm.bind(globalThis);
      globalThis.confirm = (msg) => orig(translate(String(msg ?? '')));
    }
    if (typeof globalThis.prompt === 'function') {
      const orig = globalThis.prompt.bind(globalThis);
      globalThis.prompt = (msg, def) => orig(translate(String(msg ?? '')), def);
    }
  }

  function boot() {
    hookDialogs();
    mountSwitcher();
    applyAll();
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTR_NAMES,
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  globalThis.EditHereTeamI18n = {t, lang: () => lang, setLang, DICT, PATTERNS, BRAND_SAME, TRANSLATIONS_BRIDGE};
})();