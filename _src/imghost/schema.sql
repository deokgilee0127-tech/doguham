-- 이미지 URL: 셀러 코드, 폴더, 이미지 목록, 신고, 재업로드 차단
-- images.state: on 공개, trash 휴지통, hidden 신고로 숨김(was에 숨기기 전 상태), del 지우는 중
-- codes의 '*' 줄은 서비스 전체 사용량이다. used/n은 이미지 전체를 매번 더하지 않으려고 따로 센다(하루 한 번 맞춰 본다)
CREATE TABLE IF NOT EXISTS codes(id TEXT PRIMARY KEY, label TEXT NOT NULL, limit_bytes INTEGER NOT NULL, day_limit INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS folders(id TEXT PRIMARY KEY, code TEXT NOT NULL, parent TEXT NOT NULL, name TEXT NOT NULL, gone INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, UNIQUE(code, parent, name));
CREATE TABLE IF NOT EXISTS images(id TEXT PRIMARY KEY, ext TEXT NOT NULL, code TEXT NOT NULL, folder TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, bytes INTEGER NOT NULL, w INTEGER NOT NULL DEFAULT 0, h INTEGER NOT NULL DEFAULT 0, sha TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'on', kind TEXT NOT NULL DEFAULT 'detail', star INTEGER NOT NULL DEFAULT 0, common TEXT NOT NULL DEFAULT '', ord INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, changed INTEGER NOT NULL DEFAULT 0, reviewed INTEGER NOT NULL DEFAULT 0, was TEXT NOT NULL DEFAULT 'on', lock INTEGER NOT NULL DEFAULT 0);
-- D1 무료 한도는 읽은 행 수(하루 500만)로 센다. 색인을 빼면 업체 하나의 1만 장을 매번 다 읽게 된다
CREATE INDEX IF NOT EXISTS images_own ON images(code);
CREATE INDEX IF NOT EXISTS images_folder ON images(folder);
CREATE INDEX IF NOT EXISTS images_bin ON images(state, changed) WHERE state IN ('trash', 'del');
CREATE INDEX IF NOT EXISTS folders_parent ON folders(parent);
CREATE INDEX IF NOT EXISTS images_sha ON images(sha);
CREATE TABLE IF NOT EXISTS usage_day(code TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(code, day));
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY AUTOINCREMENT, image TEXT NOT NULL, kind TEXT NOT NULL, memo TEXT NOT NULL, contact TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'open', auto INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS reports_image ON reports(image);
CREATE TABLE IF NOT EXISTS blocked(sha TEXT PRIMARY KEY, why TEXT NOT NULL, created INTEGER NOT NULL);
INSERT OR IGNORE INTO codes(id, label, limit_bytes, day_limit, active, created) VALUES('*', '전체', 9000000000, 4000, 0, 0);
