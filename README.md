# 바코드 이력 관리 웹앱

GitHub Pages + Supabase 기반의 간단한 바코드 스캔 이력 웹앱입니다.

## 기능
- 스마트폰 카메라 바코드 스캔 (html5-qrcode)
- USB/블루투스 바코드 리더기 입력 (키보드 입력 + Enter)
- 스캔할 때마다 바코드와 서버 기준 일시 자동 저장
- 최근 500건 조회, 바코드 검색, CSV 다운로드
- PC와 스마트폰에서 동일한 이력 공유

## 1. Supabase 설정
1. https://supabase.com 에서 프로젝트를 생성합니다.
2. SQL Editor에서 `supabase/schema.sql` 내용을 실행합니다.
3. Project Settings > API에서 Project URL과 anon/publishable key를 확인합니다.
4. `js/config.js`의 `SUPABASE_URL`, `SUPABASE_ANON_KEY`에 입력합니다.

주의:
- `service_role` 또는 secret key를 브라우저 코드에 절대 넣지 마세요.
- 현재 SQL 정책은 로그인 없이 누구나 이력을 읽고 추가할 수 있는 공개형 설정입니다.
- 실제 업무/민감 데이터라면 인증 및 사용자별 RLS 정책을 추가해야 합니다.
- 공개 URL을 아는 사람이 임의의 바코드를 추가할 수 있습니다.

## 2. GitHub 저장소 생성 및 업로드
1. GitHub에서 `barcode-history`라는 새 저장소를 만듭니다.
2. 저장소가 Public인지 확인합니다 (GitHub Free의 Pages는 공개 저장소 기준).
3. 이 폴더 안의 파일과 폴더를 저장소 루트에 업로드합니다.
   - `index.html`
   - `css/style.css`
   - `js/config.js`
   - `js/app.js`
   - `supabase/schema.sql`
   - `README.md`
4. `js/config.js` 수정 내용을 먼저 커밋합니다.

## 3. GitHub Pages 켜기
1. 저장소의 Settings > Pages로 이동합니다.
2. Build and deployment에서 `Deploy from a branch` 선택
3. Branch는 `main`, Folder는 `/(root)` 선택 후 Save
4. 배포가 완료되면 `https://계정명.github.io/barcode-history/` 주소로 접속합니다.

## 4. 사용
- 스마트폰: GitHub Pages HTTPS 주소로 접속하고 카메라 권한을 허용한 뒤 카메라 시작
- PC 리더기: 리더기 입력 탭에서 입력창을 선택한 후 스캔합니다. 대부분의 리더기는 Enter suffix 설정이 필요합니다.
- 리더기가 Enter를 보내지 않는다면 마지막 입력 후 기록 버튼을 눌러 저장할 수 있습니다.

## 참고 및 제한
- GitHub Pages는 정적 호스팅이며 서버 코드를 실행하지 않습니다. 데이터 저장은 Supabase가 담당합니다.
- 카메라 스캔은 HTTPS와 브라우저 권한이 필요합니다.
- 카메라 라이브러리와 Supabase JS는 CDN에서 로드되므로 최초 접속 시 인터넷 연결이 필요합니다.
- 현재 화면은 최신 500건만 조회합니다. 전체 이력 내보내기/페이지네이션은 별도 확장 가능합니다.
- Supabase 무료 플랜은 사용량/비활성 정책이 변경될 수 있으니 배포 시 공식 요금제를 확인하세요.
