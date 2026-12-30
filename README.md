# Ôn Thi Khai Phá Dữ Liệu (IT1.231.3 — FIT-UTC2)

Ứng dụng web học trắc nghiệm thích ứng (Adaptive Mastery + Spaced Retry) & thi thử chuẩn đề môn **Khai phá dữ liệu (IT1.231.3)**, tích hợp **Supabase Auth + PostgreSQL** để đồng bộ tiến độ học đa thiết bị và triển khai tự động lên **GitHub Pages**.

## Tính năng chính
- **155 câu hỏi có giải thích 3 tầng** (tổng hợp 7 Slide tóm tắt + Bộ câu hỏi Word UTC & MĐT101).
- **Học thích ứng (Adaptive Mastery):** Câu đúng liên tiếp ≥ 2 lần được đánh dấu *Đã nắm vững* và giảm lặp lại; câu sai hoặc bấm *Chưa hiểu kỹ* tự động quay lại sau 2–3 câu với đáp án A/B/C/D xáo trộn.
- **Phòng thi thử chuẩn UTC2 (15 câu / 20 phút):** Phân bổ đúng tỷ trọng từng chương, phân tích điểm mạnh/yếu và nút 1 chạm luyện lại ngay các câu làm sai.
- **Cẩm nang công thức, 4 mẫu Tự luận & Máy tính kiểm chứng** (CART Gini, Confusion Matrix P/R/F1, Min-Max / Z-Score / Decimal Scaling).
- **Đồng bộ Cloud (Supabase Auth + PostgreSQL + RLS):** Lưu tiến độ học và lịch sử thi thử theo từng tài khoản, hỗ trợ offline-first qua `localStorage`.

## Chạy cục bộ (Local)
```bash
npm install
cp .env.example .env.local
# Điền VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY vào .env.local
npm run dev
```

## Database Schema (Supabase PostgreSQL)
File migration nằm tại `supabase/migrations/001_create_study_progress_schema.sql` gồm 3 bảng đều bật Row Level Security (RLS):
- `public.user_profiles`
- `public.user_question_progress`
- `public.exam_history`
