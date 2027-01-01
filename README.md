# 런킷 — 외부 공개용 웹앱 (정적 PWA)

Pickle 미니앱 **런킷**을 누구나 브라우저에서 열 수 있는 **독립 정적 웹앱(PWA)** 으로 옮긴 폴더입니다.
서버·DB·API 키가 없고, 파일만 올리면 **월 0원** 정적 호스팅(GitHub Pages · Cloudflare Pages · Vercel 등)에서 그대로 동작합니다.

- 「날씨」: **Open-Meteo**(무료·키 불필요·CORS 허용)에서 실시간 날씨·시간별 기온·3일 예보를, Open-Meteo Air Quality에서 PM10·PM2.5를 받아 러닝 복장을 추천
- 「대회」: `data/races.json` 165개 대회 — D-DAY, 검색·필터, 내 대회 담기(브라우저 `localStorage`), 월 버튼 줄 위 「최근 업데이트」 텍스트 박스(`updatedAt`/`updateTag`/`updateNote` 가 있는 최신 변경 대회)
- 「페이스·BQ」: 안에서 「페이스 계산기」(기록↔페이스, 스플릿) | 「보스턴 BQ」 판독기를 전환
- 「인증」: 상단에 **고정(sticky) 미리보기**를 두고 바로 아래 「기록 | 스타일 | 사진·영상」(D-DAY는 「대회·기록 | 스타일 | 사진·영상」) 3탭 + 하단 고정 저장 바로 한 화면에서 고르면 바뀐 모습이 바로 보임. 「투명 스티커」(기록 스티커 PNG — 색상 화이트·블랙·레드 포인트 × 글씨 스타일 스타일 1·스타일 2·스타일 3 × 레이아웃 세로형·가로형·숫자 미니멀) | 「D-DAY 카드」(내 대회 또는 직접 입력 D-DAY + 오늘 기록 인증 카드 PNG — 화이트·레드·다크 트랙·투명 뱃지, 스토리 9:16·피드 4:5)를 기기 안 캔버스로 그려 저장. 두 화면 모두 **배경 사진·영상(선택)** 을 고르면 그 위에 합성(스토리 9:16·피드 4:5·원본 비율, 위치 상단·중앙·하단, 크기 60~130%, 어둡게 0~65%)해 `runkit-photo-YYYYMMDD.png`로 저장 — 동영상을 고르면 프레임마다 실시간으로 합성해 미리보기(재생·일시정지·길이)를 보여 주고, 「합성 영상 만들기」 버튼(canvas.captureStream + MediaRecorder, 긴 변 1280px, 소리 트랙 유지, 앞 60초까지, 진행률·취소)으로 합성하면 그 자리에 「합성 영상 저장 · 공유」 버튼(blob 링크)이 나타나 `runkit-video-YYYYMMDD.mp4/.webm`로 저장 — 설정을 바꾸면 다시 「합성 영상 만들기」로 돌아감(피클 앱 WebView가 `<a download>` 탭을 공유로 가로채 합성이 실행되지 않던 문제 수정). 고른 사진·영상은 메모리에만 두고 저장·전송하지 않음
- 「러닝화」: 17종(중국신발 포함) 비교 + 상단 주황색 **내 신발 사이즈** 바 + 외부 최저가 검색 링크
- 「업데이트 소식」 시트: `data/updates.json`을 실행 중에 불러옴
- 「핫코스」: 날씨 탭에서 진입 시 항상 맨 위부터

> Pickle 미니앱 원본은 `work/marathon-dday-2027/template.html` 이고, `index.html`은 그 `template.html`을 읽어 `tools/build.py`가 변환해 만든 사본입니다.

---

## 1. 폴더 구조

```
work/runkit-web/
├── index.html                  ← 앱 전체 (HTML+CSS+JS 한 파일, 데이터는 실행 중에 불러옴)
├── manifest.json               ← PWA 매니페스트 (홈 화면에 추가 · 앱 이름 · 아이콘)
├── sw.js                       ← 서비스 워커 (앱 껍데기 캐시 + 데이터 네트워크 우선)
├── icons/
│   ├── icon-192.png            ← PWA 아이콘
│   ├── icon-512.png
│   ├── icon-maskable-512.png   ← Android 적응형(maskable) 아이콘
│   └── apple-touch-icon-180.png
├── outfits/                    ← 러닝 복장 일러스트 14장 (m/f × 7단계, .webp)
├── data/
│   ├── races.json              ← 2027 마라톤 대회 165개 (실행 중에 fetch)
│   └── updates.json            ← 업데이트 소식 (실행 중에 fetch)
└── tools/                      ← 배포에는 필요 없지만 재생성용으로 남겨 둔 스크립트
    ├── build.py                ← 원본 template.html → index.html 변환 + 데이터/일러스트 복사
    └── make_icons.py           ← icons/*.png 생성
```

배포할 때는 `work/runkit-web/` 폴더 **전체**를 그대로 올리면 됩니다(`tools/`는 올려도 되고 빼도 됨).

---

## 2. 데이터 갱신 — 재배포·재빌드 없이 바로 반영

`index.html`은 대회와 업데이트를 파일에 박아 두지 않고, 열 때마다 아래처럼 불러옵니다.

```js
fetch('./data/races.json?t=' + Date.now(), { cache: 'no-store' })
fetch('./data/updates.json?t=' + Date.now(), { cache: 'no-store' })
```

그래서 **`data/races.json` 또는 `data/updates.json` 파일 하나만 바꿔서 저장소에 올리면(push)**
앱을 다시 빌드하거나 재배포하지 않아도, 사용자가 다음에 새로고침/재방문할 때 새 내용이 뜹니다.

- 서비스 워커(`sw.js`)도 `data/*.json`은 **네트워크 우선**으로 처리하고, 오프라인일 때만 마지막으로 받은 사본을 씁니다.
- 호스팅 사이트(GitHub Pages/Cloudflare 등)의 CDN 캐시는 보통 수십 초~1분 안에 비워지고, 주소 끝에 `?t=시각`이 붙으므로 브라우저·CDN 캐시에 옛 JSON이 남아도 걸리지 않습니다. 그래도 바로 안 보이면 1~2분 뒤 새로고침해 보세요.

### `data/races.json` 형식

배열이며 대회 하나가 객체 하나입니다. `tools/build.py`는 원본과 같은 스키마를 그대로 복사합니다.

```json
{
  "id": "chuncheon-2027",
  "name": "2027 춘천마라톤",
  "date": "2027-10-31",
  "confirmed": true,
  "dateLabel": "2027-10-31 (일)",
  "region": "domestic",
  "city": "강원 춘천",
  "courses": ["풀", "10K"],
  "regStatus": "공고전",
  "regNote": "2027년 일정 공고 전",
  "url": "https://www.chuncheonmarathon.com/",
  "infoUrl": "https://... (선택: 요강·안내 대회 페이지)",
  "highlight": "호반길 코스 · 가을 풀코스",
  "note": "",
  "regOpenDate": "2027-01-15 (선택: 접수 시작일 YYYY-MM-DD)",
  "updatedAt": "2027-01-01 (선택: 최근에 바뀐 날 YYYY-MM-DD)",
  "updateTag": "접수중 전환 (선택: 한 줄 배지)",
  "updateNote": "2027-01-01 오픈 · 입금순 900명 (선택: 한 줄 메모)"
}
```

- `region`: `domestic` | `intl`
- `regStatus`: `접수중` | `접수예정` | `공고전` | `마감` | `추첨마감`
- `courses`: `풀` · `하프` · `10K` · `5K` 등. `풀`이 있으면 BQ 인정 기간 필터에 잡힙니다.
- `updatedAt` · `updateTag` · `updateNote`(선택): 대회 탭 월 버튼 줄 위 **「최근 업데이트」** 텍스트 박스(상단 「업데이트 소식」 시트와 같은 결)에 그대로 나타납니다. `updatedAt` 이 가장 늦은 날짜인 대회만 모아 날짜순으로 `M/D 대회명 · 태그 (메모)` 한 줄씩 보여 줍니다(누르는 버튼·펼침 카드 없음). 바뀐 대회에만 이 세 필드를 달고, 날짜가 지나면 예전 `updatedAt` 은 그대로 두어도 최신 날짜 것만 표시됩니다.

### `data/updates.json` 형식

```json
[
  { "date": "2026-12-31", "label": "12/31", "summary": "한 줄 요약", "items": ["변경 1", "변경 2"] }
]
```

- 첫 번째 항목이 최신 글입니다. 최신 `date`가 지난번에 열어 본 날짜와 다르면 상단 「업데이트 소식」 버튼에 빨간 점이 생깁니다.
- 최대 8개까지 표시합니다.

### 원본에서 다시 만들기

`work/marathon-dday-2027/template.html`의 CSS·문구·기능을 고친 뒤 공개판에 반영하려면:

```bash
python3 work/runkit-web/tools/build.py      # index.html 재생성 + races/updates/outfits 복사
python3 work/runkit-web/tools/make_icons.py # 아이콘 다시 그리기 (선택)
```

> `build.py`는 공개판 전용 변환(Open-Meteo 날씨, 외부 검색 링크, Pickle 전용 코드 제거 등)을 적용합니다.
> 원본 템플릿의 구조가 크게 바뀌면 변환 지점을 다시 맞춰야 합니다.

---

## 3. 무료 배포 — 2분이면 끝

세 방법 모두 같은 결과입니다. https로 배포되면 PWA 설치(홈 화면에 추가)와 서비스 워커가 자동으로 켜집니다.

### A. GitHub Pages (추천 · 영구 무료)

1. GitHub에 새 공개 저장소를 만듭니다(예: `runkit`).
2. 이 폴더 안의 파일 전체를 저장소 루트에 올립니다. (웹에서 **Add file → Upload files** 로 드래그해도 됩니다)
   ```bash
   cd work/runkit-web
   git init && git add . && git commit -m "runkit web"
   git branch -M main
   git remote add origin https://github.com/<본인계정>/runkit.git
   git push -u origin main
   ```
3. 저장소 **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch** / Branch: **main** / Folder: **/ (root)** → **Save**
4. 1~2분 뒤 `https://<본인계정>.github.io/runkit/` 에서 열립니다.
   - 경로가 `/runkit/` 같은 하위 폴더여도 모든 링크가 상대 경로(`./`)라 그대로 동작합니다.

### B. Cloudflare Pages (빠른 CDN · 무료)

- **Direct Upload**: Cloudflare 대시보드 → Workers & Pages → Create → Pages → **Upload assets** → `work/runkit-web` 폴더를 통째로 드래그 → Deploy.
- **CLI**:
  ```bash
  cd work/runkit-web
  npx wrangler pages deploy . --project-name=runkit
  ```
- 결과 주소: `https://runkit.pages.dev`

### C. Vercel (무료)

```bash
cd work/runkit-web
npx vercel --prod
```
또는 대시보드 → Add New → Project → 이 폴더를 올리면 끝(빌드 명령 없음, Output Directory: `.`).
결과 주소: `https://<프로젝트>.vercel.app`

### 로컬에서 미리보기

```bash
cd work/runkit-web
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```
(서비스 워커는 `localhost` 또는 `https`에서만 켜집니다. `file://`로 열면 데이터 fetch가 막혀 「불러오지 못했어요」 안내가 뜹니다.)

### 홈 화면에 추가 (앱처럼 사용)

- **Android Chrome**: 주소창 메뉴 ⋮ → **홈 화면에 추가** / 설치
- **iPhone Safari**: 공유 버튼 → **홈 화면에 추가**
- **PC Chrome/Edge**: 주소창 오른쪽 설치 아이콘(또는 메뉴 → 앱으로 설치)

---

## 4. 공개판에서 바뀐 점 (원본 Pickle 미니앱 → 공개 웹)

| 항목 | Pickle 미니앱 | 공개 웹앱 |
|---|---|---|
| 대회 데이터 | `index.html`에 빌드 시점에 박아 둠 | `data/races.json?t=시각` 실행 중 로드(실패 시 안내 + 「다시 시도」) |
| 업데이트 소식 | HTML에 박아 둠 | `data/updates.json?t=시각` 실행 중 로드 |
| 날씨 | 앱 백엔드 `api/weather` (기상청·WeatherKit·AirKorea) | **Open-Meteo Forecast + Air Quality**(브라우저 직접 호출, 키 없음) |
| 접수 알림 링크 `prompt:...` | 피클에게 알림 요청 | 제거 — 알림(벨)은 이 브라우저에만 저장되는 표시용 |
| 러닝화 최저가 `prompt:...` | 피클에게 최저가 요청 | 「네이버 최저가 검색」·「다나와 최저가 비교」 새 탭 검색 링크 (고른 사이즈를 검색어에 포함) |
| 공식 홈페이지 링크 | 정적 링크 94개(앱 제한)만 열림 | 모든 대회 `https` 링크를 새 탭으로 직접 열기(+ `http`는 안내) |
| 기본 선택 대회 | `seoul-2027` 개인 선택·목표 기록 기본값 | 없음(처음엔 빈 「내 대회」) |
| 저장 키 | `md_*` | `rk_*` (브라우저 `localStorage`, 기기별) |
| 알림 발송 | 백엔드 `api/load`·자동 점검 | 없음 (알림 발송 기능 없음) |

### 날씨 계산 규칙 (원본 그대로)

- **아침 최저(03~10시)**: 오늘의 「최저」는 03~10시 시간별 기온의 최솟값으로 계산합니다. (밤사이 떨어진 한파를 「오늘 최저」로 세지 않기 위함)
- **밤 최저 분리(20시~)**: 20시 이후 기온이 아침 최저보다 **3°C 이상** 낮으면 `밤 -N°`로 따로 표시합니다.
- **「지금」 배지 + 자동 스크롤**: 현재(한국 시간) 시각과 같은 시간 카드에 「지금」 배지를 달고, 그 카드가 맨 앞·화면 안에 오도록 가로 스크롤을 맞춥니다. 이미 지난 시간 카드는 기본 화면에서 접힙니다.
- **대기질**: Open-Meteo Air Quality의 `pm10`, `pm2_5` 값을 한국 환경부 등급(좋음/보통/나쁨/매우나쁨)으로 변환. 대기질 응답이 없거나 값이 비면 「정보 없음」으로 표시하고 날씨는 그대로 보여 줍니다.
- **지역**: 기본 9곳(서울 송파 · 남양주 덕소 · 인천 · 수원 · 대전 · 대구 · 부산 · 광주 · 제주) + 검색으로 추가한 지역(브라우저에 최대 6곳 저장). 검색은 Open-Meteo 지오코딩 → OpenStreetMap Nominatim 순서로 찾습니다.
- 표시는 모두 **한국 시간(Asia/Seoul)** 기준입니다.

---

## 5. 보안 · 개인정보

- **비밀 키 없음**: 기상청 `KMA_API_KEY` 등 어떤 API 키도 이 폴더에 없습니다. Open-Meteo는 키가 필요 없는 공개 API입니다.
- **개인 상태 없음**: 진호님의 대회 선택(`seoul-2027`), 목표 기록, 알림 설정, 사이즈 등 어떤 저장값도 `index.html`·`data/*.json`에 들어 있지 않습니다. 사용자가 브라우저에서 직접 고른 값만 각자의 기기 `localStorage`(`rk_*` 키)에 저장됩니다.
- **외부로 나가는 요청**은 Open-Meteo(날씨·대기질·지오코딩)와 지역 검색 시 Nominatim, 그리고 사용자가 누를 때만 열리는 새 탭 링크뿐입니다. 어떤 사용자 데이터도 외부로 보내지 않습니다.

---

## 6. 알려진 한계

1. **인터넷 필요**: 날씨·대기질·대회 데이터는 실시간으로 불러옵니다. 첫 방문 뒤 오프라인이 되면 서비스 워커 캐시에 남은 마지막 대회·업데이트 데이터로 열리지만, 날씨는 「불러오지 못했어요: 다시 시도」 안내가 뜹니다(원본처럼 미리 저장해 둔 기본 날씨 데이터는 넣지 않음).
2. **대기질 값 출처**: Open-Meteo Air Quality(CAMS 유럽중앙기상예보센터 기반) 값을 씁니다. 한국 측정소 이름(예: 상대원동)과 측정 시각 표기는 나오지 않고, 대기질 조회 시각만 표시됩니다. 값이 비어 있으면 「정보 없음」.
3. **알림 없음**: 원본의 「접수 시작 알림」은 피클 앱이 아침 9시 이후 보내 주는 기능이었습니다. 공개 웹에서는 벨 표시(관심 대회)와 「접수 알림」 필터만 동작하고 별도 푸시 알림은 발송되지 않습니다.
4. **최저가 검색**: 원본은 피클이 실시간 최저가를 찾아 줬지만, 공개 웹에서는 모델명+사이즈로 네이버·다나와 검색 결과를 새 탭에 여는 방식입니다(가격 자동 비교 없음).
5. **지역 검색 정확도**: Open-Meteo 지오코딩이 한국어 지명을 일부만 찾아서, 못 찾으면 OpenStreetMap Nominatim으로 다시 찾습니다. Nominatim도 못 찾는 소규모 지명(동·읍 단위 일부)은 검색되지 않을 수 있습니다. 기본 9곳과 주요 도시는 바로 선택됩니다.
6. **`http://` 대회 홈페이지**: 공개 웹에서는 버튼으로 열 수 있지만 브라우저가 「보안 연결 아님」 경고를 띄울 수 있습니다.
7. **수동 데이터 갱신**: 원본 미니앱은 매일 새벽 3시에 자동 점검·업데이트했지만, 공개판은 `data/races.json`·`data/updates.json`을 올려 주는 만큼만 최신입니다. (원본 데이터가 갱신되면 `tools/build.py`를 다시 돌리거나 JSON 두 개만 복사해 push)
8. **호스팅 계정**: 실제 배포는 진호님(또는 관리자)의 GitHub/Cloudflare/Vercel 계정이 필요합니다. 이 폴더만 만들어 두면 배포는 위 3장의 절차로 누구나 2분 안에 할 수 있습니다.
