/** Tải lại để lên bản mới chỉ khi không cắt ngang việc gì: đang ở trang Hôm nay. */
export function safeToReload(s: { hash: string; chatting: boolean; downloading: boolean }): boolean {
  return s.hash.replace(/^#\/?/, '') === '' && !s.chatting && !s.downloading
}
