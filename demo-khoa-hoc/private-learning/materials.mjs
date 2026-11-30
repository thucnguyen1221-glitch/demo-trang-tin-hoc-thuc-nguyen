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
      ['Trong Word, muốn riêng một trang nằm ngang giữa các trang đứng, nên dùng gì?', ['Ngắt dòng ở đầu và cuối trang', 'Chỉ chèn ngắt trang', 'Ngắt phần trước và sau trang'], 2]
    ]
  };

export const wordGuide = [
  'Soạn thông báo họp nhóm gồm tiêu đề, ngày, địa điểm và nội dung.',
  'Căn giữa tiêu đề, in đậm ngày và tạo bảng hai cột cho lịch họp.',
  'Xem trước khi in và xuất thành PDF.'
];

export const officePractice = {
  title: 'Thực hành bảng chi tiêu Excel',
  instructions: 'Nhập tên các khoản chi vào A2:A4 và số tiền vào B2:B4. Dùng Excel tính ba kết quả rồi điền số để kiểm tra.',
  rows: [
    ['B2', 'Văn phòng phẩm', 120000],
    ['B3', 'In tài liệu', 80000],
    ['B4', 'Vận chuyển', 160000]
  ],
  guide: [
    'Định dạng cột số tiền để hiển thị dấu phân cách hàng nghìn.',
    'Sắp xếp các khoản chi từ cao đến thấp, giữ dòng tổng ở cuối bảng.'
  ]
};
