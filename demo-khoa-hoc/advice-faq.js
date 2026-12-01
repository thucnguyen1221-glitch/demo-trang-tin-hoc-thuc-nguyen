export const adviceContacts = {
  registration: '/lien-he.html#dang-ky',
  zalo: 'https://zalo.me/0973987939',
};

export const adviceTopics = [
  {
    label: 'Tin học thiếu nhi',
    match: /\b(thieu nhi|hoc sinh|lop [3-9]|cho be|phu huynh|canva|luyen go|hoc thu)\b/,
    answer: 'Lớp thiếu nhi dành cho học sinh lớp 3–9. Các em bắt đầu từ thao tác máy tính và luyện gõ, rồi thực hành Word, Excel, PowerPoint và Canva. Phụ huynh có thể hẹn xem lớp và hỏi về buổi học thử.',
    link: ['Xem khóa thiếu nhi', '/tin-hoc-thieu-nhi.html'],
  },
  {
    label: 'Chứng chỉ CNTT',
    match: /\b(chung chi|cntt|co ban|nang cao|on thi|iu0[789])\b/,
    answer: 'Trung tâm có lớp ôn thi chứng chỉ CNTT Cơ bản và Nâng cao. Lớp Nâng cao tập trung vào xử lý văn bản, bảng tính và trình chiếu. Đại học Thủ Dầu Một tổ chức thi và thông báo việc cấp chứng chỉ.',
    link: ['Xem khóa ôn thi CNTT', '/luyen-thi-chung-chi.html'],
  },
  {
    label: 'Tin học văn phòng',
    match: /\b(van phong|word|excel|powerpoint|ppt|bao cao|di lam|soan thao|in an)\b/,
    answer: 'Lớp văn phòng dành cho người đi làm và người mới bắt đầu. Anh chị sẽ thực hành soạn văn bản Word, lập báo cáo Excel, làm bài trình chiếu PowerPoint và in ấn.',
    link: ['Xem khóa văn phòng', '/tin-hoc-van-phong.html'],
  },
  {
    label: 'Học phí và ca học',
    match: /\b(hoc phi|bao nhieu|gia tien|chi phi|so buoi|ca hoc|lich hoc|gio hoc|hoc bu)\b/,
    answer: 'Học phí, số buổi và ca học cần được thầy Thức xác nhận theo khóa và lớp. Anh chị có thể để lại khung giờ thuận tiện ở biểu mẫu hoặc nhắn Zalo để hỏi trực tiếp.',
    link: ['Hỏi học phí và ca học', adviceContacts.registration],
  },
  {
    label: 'Lịch và đăng ký thi',
    match: /\b(lich thi|ngay thi|ky thi|dot thi|thi khi nao|ho so|dang ky thi|le phi thi|han nop|nhan chung chi|bao gio thi)\b/,
    answer: 'Ngày thi, hạn hồ sơ và lệ phí thi theo thông báo của Đại học Thủ Dầu Một. Trang Lịch thi có thông báo và nút dẫn tới cổng đăng ký thi của trường.',
    link: ['Xem lịch và đăng ký thi', '/lich-thi.html'],
  },
  {
    label: 'Địa chỉ lớp học',
    match: /\b(dia chi|duong di|chi duong|ban do|o dau|cong 1|gui xe|gio tiep|lien he|so dien thoai|zalo)\b/,
    answer: 'Lớp học ở 244/33/32 Phú Lợi, Thủ Dầu Một, đối diện cổng 1 Đại học Thủ Dầu Một. Anh chị có thể gọi hoặc nhắn Zalo 097 398 7939 để hẹn xem lớp và hỏi chỗ gửi xe.',
    link: ['Mở bản đồ và thông tin liên hệ', '/lien-he.html'],
  },
];

export function findAdvice(question) {
  const query = question.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
  const priorities = [4, 3, 5, 0, 1, 2];
  const topic = priorities.map(index => adviceTopics[index]).find(entry => entry.match.test(query));
  if (topic) return topic;
  if (/\b(tu van|dang ky|ghi danh)\b/.test(query)) return {
    answer: 'Anh chị có thể chọn khóa và gửi thông tin qua biểu mẫu. Thầy Thức sẽ liên hệ để tư vấn về lớp phù hợp.',
    link: ['Mở biểu mẫu tư vấn', adviceContacts.registration],
  };
  return { answer: 'Anh chị đang quan tâm khóa nào? Hãy chọn một câu hỏi gợi ý hoặc nhắn Zalo để thầy Thức tư vấn cụ thể.' };
}
