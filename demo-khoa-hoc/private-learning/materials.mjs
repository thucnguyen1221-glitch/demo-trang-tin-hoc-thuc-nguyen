export const quizzes = {
    basic: [
      ['Để lưu tài liệu đang mở trong Word trên Windows, dùng phím tắt nào?', ['Ctrl + P', 'Ctrl + S', 'Ctrl + Z'], 1],
      ['Trong Excel, địa chỉ B3 chỉ ô nào?', ['Cột B, hàng 3', 'Cột C, hàng 2', 'Hàng B, cột 3'], 0],
      ['Công thức nào tính tổng các ô B2 đến B4?', ['=MAX(B2:B4)', '=AVERAGE(B2:B4)', '=SUM(B2:B4)'], 2],
      ['Khi nhận được liên kết yêu cầu nhập mật khẩu từ địa chỉ lạ, em nên làm gì?', ['Mở ngay để kiểm tra', 'Xác minh người gửi qua kênh tin cậy', 'Chuyển tiếp cho mọi người'], 1],
      ['Thư mục trên máy tính dùng để làm gì?', ['Tổ chức tệp và thư mục con', 'Tăng độ sáng màn hình', 'Đổi định dạng tệp tự động'], 0]
    ],
    advanced: [
      ['Trong Word, muốn tạo mục lục tự động cho báo cáo nhiều chương, nên định dạng tiêu đề bằng gì?', ['Tăng cỡ chữ thủ công', 'Dùng các kiểu Heading', 'Chèn hộp văn bản'], 1],
      ['Công thức nào nhân B2 với đơn giá tại E1 và giữ nguyên E1 khi sao chép xuống?', ['=B2*E1', '=B2*E2', '=B2*$E$1'], 2],
      ['Cần tổng hợp doanh thu theo nhiều nhóm sản phẩm từ một bảng dài. Công cụ Excel nào phù hợp?', ['PivotTable', 'Find and Replace', 'Freeze Panes'], 0],
      ['Muốn áp dụng cùng vị trí logo cho nhiều slide PowerPoint, nên chỉnh ở đâu?', ['Notes Page', 'Slide Master', 'Slide Sorter'], 1],
      ['Trong Word, muốn riêng một trang nằm ngang giữa các trang đứng, nên dùng gì?', ['Ngắt dòng ở đầu và cuối trang', 'Chỉ chèn ngắt trang', 'Ngắt phần trước và sau trang'], 2],
      ['Muốn tiêu đề bảng lặp lại ở đầu mỗi trang, dùng lệnh nào?', ['Repeat Header Rows', 'Split Cells', 'Sort'], 0],
      ['Muốn tạo thư mời cá nhân hóa từ danh sách Excel, dùng công cụ nào?', ['Track Changes', 'Mail Merge', 'Compare'], 1],
      ['Công thức nào phù hợp để cộng số tiền theo cả tháng và nhóm chi phí?', ['COUNTIFS', 'AVERAGEIF', 'SUMIFS'], 2],
      ['Khi thêm dữ liệu nguồn vào bảng Excel, cần làm gì để PivotTable hiển thị số liệu mới?', ['Refresh PivotTable', 'Freeze Panes', 'Print Preview'], 0],
      ['Để giới hạn cột nhóm chi phí vào danh sách các lựa chọn hợp lệ, dùng gì?', ['Filter', 'Data Validation', 'Conditional Formatting'], 1],
      ['Muốn dùng cột ở hàng tương đối nhưng khóa cột F trong công thức, viết tham chiếu nào?', ['F$2', '$F$2', '$F2'], 2],
      ['Hiệu ứng chuyển từ slide này sang slide khác thiết lập ở thẻ nào?', ['Transitions', 'Animations', 'Review'], 0],
      ['Khi muốn xem ghi chú riêng lúc trình chiếu, chọn chế độ nào?', ['Slide Sorter', 'Presenter View', 'Outline View'], 1],
      ['Để người xem nhấn vào một hình và chuyển đến slide cụ thể, thêm gì?', ['Nhóm đối tượng', 'Ghi chú diễn giả', 'Liên kết đến slide'], 2],
      ['Muốn đổi bố cục trên một nhóm slide đã có mà vẫn giữ nội dung, nên làm gì?', ['Cập nhật bố cục phù hợp trong Slide Master và áp dụng lại', 'Chuyển từng slide sang ảnh', 'Thay đổi kích cỡ giấy in'], 0],
    ]
  };

export const wordGuide = [
  'Soạn thông báo họp nhóm gồm tiêu đề, ngày, địa điểm và nội dung.',
  'Căn giữa tiêu đề, in đậm ngày và tạo bảng hai cột cho lịch họp.',
  'Xem trước khi in và xuất thành PDF.'
];

export const advancedGuide = [
  'IU07 · Word: dùng Heading 1 và Heading 2 cho báo cáo, chèn mục lục tự động và cập nhật sau khi sửa.',
  'IU07 · Word: chuyển riêng trang bảng rộng sang khổ ngang bằng ngắt phần, lặp tiêu đề bảng và kiểm tra PDF.',
  'IU08 · Excel: tính thành tiền từng dòng trong mẫu, dùng SUMIFS tổng hợp theo tháng và nhóm, rồi kiểm tra tổng chung.',
  'IU08 · Excel: tạo PivotTable phân nhóm chi phí, thêm bộ lọc tháng và làm mới sau khi bổ sung một dòng.',
  'IU09 · PowerPoint: áp dụng màu và logo trong Slide Master, giữ một bố cục cho ba slide.',
  'IU09 · PowerPoint: tạo biểu đồ từ mẫu Excel, thêm một liên kết điều hướng và thử chế độ Presenter View.',
];

export const practiceFiles = {
  'mau-thong-bao.docx': ['Mẫu Word · Thông báo họp nhóm', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  'mau-bang-chi-phi.xlsx': ['Mẫu Excel · Bảng chi phí theo tháng', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  'mau-bao-cao.pptx': ['Mẫu PowerPoint · Báo cáo chi phí', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
};

export const officePractice = {
  title: 'Thực hành bảng chi tiêu Excel',
  instructions: 'Nhập tên các khoản chi vào A2:A7 và số tiền vào B2:B7. Tính tổng, trung bình và khoản lớn nhất rồi điền để kiểm tra.',
  rows: [
    ['B2', 'Văn phòng phẩm', 120000],
    ['B3', 'In tài liệu', 80000],
    ['B4', 'Vận chuyển', 160000],
    ['B5', 'Bìa hồ sơ', 220000],
    ['B6', 'Mực in', 100000],
    ['B7', 'Giấy A4', 40000],
  ],
  guide: [
    'Buổi Word: mở mẫu thông báo, thay dữ liệu và định dạng bảng. Xuất PDF để kiểm tra trước khi in.',
    'Buổi Excel: mở mẫu bảng chi phí, điền thành tiền, lọc tháng 11 và tìm khoản lớn nhất.',
    'Buổi PowerPoint: mở mẫu báo cáo, thay số liệu, chèn biểu đồ và giữ tiêu đề nhất quán.',
  ]
};
