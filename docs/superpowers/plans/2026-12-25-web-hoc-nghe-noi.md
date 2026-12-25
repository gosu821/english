# Web luyện nghe nói – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Chủ dự án đã bảo "cứ làm hết, có gì sửa sau": làm liền mạch, không dừng chờ duyệt.

**Goal:** Web PWA tĩnh gồm 10 bài nghe nói có audio giọng Mỹ, cùng phần nói chuyện với AI qua API của người học.

**Architecture:** Bài soạn bằng văn bản trong `content/`, script Python tạo MP3 và JSON có mốc thời gian. Web React đọc JSON đó, một trình phát chung cho mọi phần. Logic (tiến độ, trình phát, AI) tách khỏi giao diện để test.

**Tech Stack:** Vite, React, TypeScript, Tailwind 4, motion, lucide-react, vite-plugin-pwa, Vitest, Playwright; Kokoro ONNX để tạo audio.

**Spec:** `docs/superpowers/specs/2026-12-25-web-hoc-nghe-noi-design.md`

## Global Constraints

- Truyện mới hoàn toàn; không dùng nội dung hay tên Effortless English trong web.
- Giọng Mỹ (`af_*`, `am_*`). Khoảng lặng hỏi đáp 4 giây. Dưới 6 MB mỗi bài.
- Bài học chạy được khi chưa nhập API và khi mất mạng (đã tải).
- Giao diện tiếng Việt; nút tối thiểu 44px; sáng/tối; tôn trọng "giảm chuyển động".
- Hệ màu: chàm = nghe, cam = nói, xanh lá = xong. Heading Baloo 2, chữ thường Be Vietnam Pro (từ `ui-ux-pro-max`, tự lưu font, không gọi mạng ngoài).
- Thay shadcn/ui bằng thành phần tự viết: kho thành phần shadcn không truy cập được từ môi trường này.

## Review Focus

1. localStorage hỏng hoặc bị chặn → web vẫn mở, dùng giá trị mặc định. (Task 2)
2. Học qua nửa đêm hoặc bỏ vài ngày → chuỗi ngày tính đúng theo giờ máy. (Task 2)
3. Base URL dán cả `/chat/completions` hoặc thừa `/` → vẫn gọi đúng. (Task 3)
4. API trả JSON thường thay vì trả dần, hoặc cắt dòng SSE giữa chừng → vẫn đọc đủ. (Task 3)
5. Kéo tua đến cuối file → không được tính là đã nghe. (Task 2)

## Tasks

### Task 1: Nội dung và audio
**Files:** `content/lessons/01.txt`…`10.txt`, `tools/build_lessons.py`, ra `public/audio/NN/{story,now,future,phrases,qa}.mp3`, `src/data/lessons/NN.json`; test `src/data/lessons.test.ts`.
**Produces:** `Lesson {id,title,titleVi,summaryVi,story:{en,vi}[],now:string[],future:string[],phrases:{en,vi,examples:[string,string]}[],qa:{q,a}[],audio:Record<Track,{duration:number,cues:[number,number][]}>}`. Cue `qa` xen kẽ hỏi, đáp; cue `phrases` theo bộ ba cụm, ví dụ 1, ví dụ 2.
- [ ] Test: 10 bài; truyện 210–270 từ; 8–12 cụm; 35–45 câu hỏi; `now`/`future` cùng số câu với truyện; cue tăng dần, đủ số; khoảng hỏi→đáp ≥ 4 giây; mỗi bài < 6 MB.
- [ ] Soạn bài, tạo audio, đối chiếu audio với chữ bằng máy nhận giọng nói. Test đạt. Commit.

### Task 2: Tiến độ, trình phát, tải bài
**Files:** `src/lib/{store,progress,coverage,offline,usePlayer}.ts(x)` và test.
**Produces:** `completePart(state,lesson,part,today)`, `currentPlan(state,today)`, `streak(days,today)`, `localDate(d)`, `Coverage.tick(t)/ratio()`, `cueAt(cues,t)`, `usePlayer(...)`, `downloadLesson/removeLesson/isDownloaded/audioSrc`.
- [ ] Test trước: đủ việc trong ngày thì hôm sau mới sang ngày kế; hết ngày 7 sang bài sau; chuỗi còn sống nếu học hôm qua; tua không tính nghe; tải lỗi một file thì xóa hết phần dở; dữ liệu hỏng trả mặc định. Code. Commit.

### Task 3: Gọi AI và giọng nói
**Files:** `src/lib/{ai,prompts,speech,useRecorder}.ts` và test.
**Produces:** `normalizeBaseUrl`, `checkBaseUrl(url,pageProtocol)`, `chat(settings,messages,onDelta,signal)`, `transcribe(settings,blob)`, `AiError{kind}`; kind: `auth|address|model|quota|server|network|empty|other`.
- [ ] Test trước với API giả: SSE cắt giữa dòng, JSON thường, 401, 404, 404 model, 429, 500, mất kết nối, không gửi key khi trống. Code. Commit.

### Task 4: Giao diện
**Files:** `src/{main,App}.tsx`, `src/index.css`, `src/screens/{Today,Lessons,Lesson,Chat,Settings}.tsx`, `src/components/*`, `vite.config.ts`, biểu tượng.
- [ ] Dựng 5 màn hình và chuyển động theo spec. `npm run build` không lỗi. Commit.

### Task 5: Chạy thật và rà soát
**Files:** `e2e/app.spec.ts`, `README.md`.
- [ ] Playwright khổ điện thoại: phát truyện, chờ tôi, tải bài rồi ngắt mạng và tua, thu âm bằng mic giả, nhập API giả, trò chuyện, lỗi API.
- [ ] Xem ảnh chụp sáng/tối, 375px, máy tính, chữ to. Sửa. Rà lại toàn bộ mã. Commit, push.
