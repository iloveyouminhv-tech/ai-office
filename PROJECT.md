# AI Office — sổ tay dự án

> AI nào (Claude, Antigravity...) làm tiếp cũng PHẢI đọc file này trước, và cập nhật mục "Nhật ký" khi xong việc.

## Mục tiêu
Văn phòng AI cá nhân: chat với nhân viên AI, pet hiển thị trạng thái, giao diện tùy biến theo gu.
Giai đoạn 1: dùng một mình. Chia sẻ cho bạn bè/người dùng khác để sau.

## Quyết định đã chốt (đừng đổi nếu chưa hỏi chủ dự án)
- Web app: Vite + React + TypeScript. Sau này có thể bọc Tauri thành app desktop.
- Phong cách mặc định: pixel hồng, lưới nền, viền đậm, bóng cứng (không blur). Tham chiếu: mascot ma pixel "Pixo".
- Theme chỉ là DỮ LIỆU: biến màu trong `src/index.css` + danh sách trong `src/themes.ts`. Không viết màu cứng trong component.
- Pet: vẽ từ lưới ký tự trong `src/Pet.tsx`, màu lấy từ biến CSS `--pet-*`. 3 trạng thái: idle, thinking, happy.
- API key: lưu cục bộ trên máy người dùng, KHÔNG đưa lên git hay server. Không bao giờ commit file `.env`.
- Cấu hình người dùng (theme, layout, pet) dùng JSON có trường `version`.
- Tiện ích chia làm 3 loại: (1) dữ liệu thuần, (2) có logic nhưng chạy trong sandbox, (3) kết nối ra ngoài, mặc định tắt.

## Quy ước code
- TypeScript, định dạng bằng Prettier (`.prettierrc`), kiểm tra bằng ESLint.
- Chú thích bằng tiếng Việt, tên biến tiếng Anh.
- Mỗi lần chỉ một AI sửa một việc. Commit sau mỗi phần nhỏ chạy được.

## Nhật ký
- [x] Dựng dự án Vite, đẩy lên GitHub (private).
- [x] Bản khởi đầu: chat giả, 3 theme, pet 3 trạng thái.
- [ ] Việc tiếp theo: lưu lịch sử chat, thêm trang cài đặt, rồi mới nối AI thật qua gateway cục bộ.
