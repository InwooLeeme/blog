# InwooLeeme.dev

> Next.js 16 + MDX 기반 개인 기술 블로그. 알고리즘 풀이와 개발 노트를 정리합니다.

🔗 https://inwooleeme.vercel.app

---

## 주요 기능

### 콘텐츠
- **MDX 글 작성** — `content/posts/*.mdx`
- **알고리즘 노트** — `content/notes/**/*.mdx`, 폴더 트리 사이드바
- **블로그 목록** — 아티클·풀이 로그·전체 탭, 제목·태그 검색, 태그 필터 (`/blog`, 기본은 아티클)
- **태그 시스템** — 태그별 페이지(`/blog/tags/[tag]`), 블로그 목록과 같은 한 줄 목록
- **글 검색** — Fuse.js 기반 클라이언트 검색 (`Cmd+K`)
- **목차(TOC)** — 1024px 이상은 tocbot 기반 sticky 사이드바, 그보다 좁으면 떠 있는 목차 버튼
- **댓글** — Giscus
- **관련 글 / 이전·다음 글** — 관련 글은 태그 겹침 점수 기반, 이전·다음은 시리즈 회차 또는 날짜순

### 글쓰기 도구 (커스텀 MDX 컴포넌트)
- `<Callout>` — info / warn / danger 변형
- `<Steps>` / `<Step>` — 절차 표시
- `<Complexity>` — 시간/공간 복잡도 박스
- `<ProblemMeta>` — BOJ/AtCoder/Codeforces 등 문제 메타
- `<Rank>` — 알고리즘 랭크 배지
- **코드 블록** — Monokai 테마, 파일명 헤더, diff 표기, 라인 번호/하이라이트
- **수식** — KaTeX (`$inline$`, `$$block$$`)
- **이미지** — `next/image` 자동 적용

### 디자인 / 발견성
- **동적 OG 이미지** — `next/og` 기반, 글마다 자동 생성 (Pretendard 폰트 번들)
- **커버 이미지 fallback** — `cover` 미지정 시 OG 이미지 자동 재사용
- **홈** — 짧은 소개, 성도, 대표 글(`siteConfig.featuredSlugs`)과 최근 글 6개 목록
- **다크 모드** — `next-themes` 시스템 설정 연동
- **읽기 진행 바** — 글 페이지 상단 표시
- **반응형 레이아웃** — 모바일에서 목차·맨 위로 버튼은 아래로 읽는 동안 숨김

### SEO / 배포
- `metadataBase` + OpenGraph / Twitter Card 메타데이터
- `src/app/sitemap.ts`, `src/app/robots.ts`로 `sitemap.xml` / `robots.txt` 생성
- Vercel Analytics

---

## 기술 스택

| 분야 | 사용 도구 |
|---|---|
| 프레임워크 | Next.js 16 (App Router) + React 19 |
| 스타일 | Tailwind CSS v4, shadcn/ui, lucide-react |
| 콘텐츠 | next-mdx-remote, gray-matter, remark-gfm, remark-math |
| 코드 하이라이트 | rehype-pretty-code, Shiki, `@shikijs/transformers` |
| 수식 | rehype-katex, KaTeX |
| 검색 | Fuse.js |
| 댓글 | @giscus/react |
| OG 이미지 | `next/og` (Satori), Pretendard |
| 분석 | @vercel/analytics |
| 배포 | Vercel |

---

## 프로젝트 구조

```
.
├── content/
│   ├── posts/              # 블로그 글 (.mdx)
│   └── notes/              # 알고리즘 노트 (.mdx, 폴더 = 카테고리)
├── public/
│   └── avatar.png
├── src/
│   ├── assets/fonts/       # OG용 OTF, 웹폰트 원본과 문자 범위별 서브셋
│   ├── app/                # App Router
│   │   ├── blog/           # 블로그 인덱스, 글 페이지, 태그 페이지
│   │   ├── notes/          # 노트 인덱스, 동적 라우트
│   │   ├── about/          # 소개 페이지 (데이터는 lib/about.ts)
│   │   ├── components/     # 도메인 컴포넌트 (PostRow, SeriesNavigation 등)
│   │   ├── opengraph-image.tsx           # 사이트 기본 OG
│   │   └── blog/[slug]/opengraph-image.tsx  # 글별 동적 OG
│   ├── components/ui/      # shadcn/ui 프리미티브
│   └── lib/
│       ├── posts.ts        # MDX 글 로드/정렬/필터
│       ├── notes.ts        # 노트 트리 빌드
│       └── utils.ts
└── next.config.ts
```

---

## 시작하기

Node.js 24를 사용합니다.

```bash
# 의존성 설치
npm ci

# 개발 서버 (포트 3001)
npm run dev

# 빌드 (sitemap 자동 생성 포함)
npm run build

# 프로덕션 실행
npm run start

# 린트
npm run lint
```

`http://localhost:3001` 에서 확인.

### 성능 예산 (Lighthouse CI)

PR과 `main`·`develop` 푸시마다 GitHub Actions의 `Lighthouse budget` 잡이 페이지별로 나뉘어 병렬로 프로덕션 빌드를 띄우고
홈, 블로그 목록, 글 하나, 소개, 노트를 모바일 설정으로 3번씩 측정합니다(중앙값 기준, 설정은 `lighthouserc.json`).
검사 페이지를 바꾸면 `.github/workflows/ci.yml`의 매트릭스도 같이 바꿉니다.

| 항목 | 기준 | 넘으면 |
| --- | --- | --- |
| 폰트 / CSS / JS 전송 크기 | 240KB / 40KB / 260KB 이하 | 실패 |
| LCP | 2.5초 이하 | 실패 |
| CLS | 0.1 이하 | 실패 |
| 접근성, SEO 점수 | 100 | 실패 |
| 성능 점수, TBT | 80 이상, 400ms 이하 | 경고 |

점수는 실행마다 흔들리므로 실패 기준은 크기처럼 흔들리지 않는 값 위주로 둡니다.
측정 리포트는 실행 결과의 `lighthouse-reports-<페이지>` 아티팩트에서 받을 수 있습니다.
로컬에서는 `npm run build` 후 `npm run lighthouse`로 같은 검사를 돌립니다.

### 본문 폰트 관리

Pretendard의 글리프를 보존한 `Blog Sans` 서브셋을 자체 호스팅합니다.
`unicode-range`로 파일을 나눠 현재 페이지에 필요한 파일만 로드합니다. 두 굵기(400, 700) 모두 원본의 14,336자를 유지합니다.

| 묶음 | 담긴 글자 | 받는 페이지 |
| --- | --- | --- |
| `latin` | 영문·숫자·자주 쓰는 문장부호 | 모든 페이지 |
| `hangul-core` | 지금 글(`content/`)과 화면 문구(`src/`)에 실제로 쓰인 한글 | 거의 모든 페이지 |
| `hangul-00`~`10` | core에 없는 나머지 한글, 1,024자 블록 | 그 블록의 글자가 나오는 페이지 |
| `symbols` | 그리스·키릴·가나 등 | 그 글자가 나오는 페이지 |

새 글에 core에 없는 한글이 나와도 블록 파일로 제대로 그려지므로, 글을 쓸 때마다 다시 생성할 필요는 없습니다.
`npm run fonts:check`로 core에 없는 글자를 확인하고, 쌓였으면 다시 생성해 첫 로드를 가볍게 유지합니다.

- 원본: `src/assets/fonts/pretendard-source/`
- 생성 파일: `src/assets/fonts/pretendard-subsets/`, `src/app/styles/pretendard.css`
- 라이선스: [`OFL.txt`](src/assets/fonts/OFL.txt). 파생 폰트는 예약된 원본 이름과 구별해 `Blog Sans`로 명명합니다.

원본 폰트를 교체하거나 core에 없는 글자가 쌓였을 때 아래 명령으로 재생성합니다. 생성 스크립트는 문자 누락과 글자 폭·윤곽 변경도 검사합니다.
재생성하면 글리프가 그대로인 파일도 바이너리가 조금 바뀔 수 있으니, 담긴 글자가 바뀌지 않은 파일은 `git checkout`으로 되돌려 커밋을 작게 유지합니다.

```bash
python3 -m venv /tmp/blog-font-tools
/tmp/blog-font-tools/bin/pip install 'fonttools[woff]==4.65.0'
/tmp/blog-font-tools/bin/python scripts/subset-fonts.py
```

생성 파일은 저장소에 포함하므로 일반 개발·CI 빌드에는 Python이 필요하지 않습니다.
폰트 분할 방식은 [fontTools 문서](https://fonttools.readthedocs.io/en/latest/subset/index.html)와
[unicode-range 문서](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face/unicode-range)를 참고합니다.

---

## 글 작성 방법

### 1. 파일 생성

`content/posts/` 아래에 `.mdx` 파일 추가. 파일명이 슬러그가 됩니다.

```
content/posts/atcoder_weekday_073.mdx
→ /blog/atcoder_weekday_073
```

반복해서 쓰는 글은 초안 생성 스크립트를 쓰면 번호·날짜·시리즈·기본 태그가 채워진 `draft: true` 파일이 만들어집니다.

| 명령 | 만드는 글 |
|---|---|
| `npm run new:saa` | AWS SAA 학습 기록 (`aws_saa_day_NNN.mdx`, 다음 회차 번호 자동) |
| `npm run new:atcoder` | AtCoder 풀이 로그 (`summary`를 채워야 `npm run publish`로 발행) |

### 2. Frontmatter 작성

```yaml
---
title: "AtCoder Weekday Contest 073"
date: "2026-05-21"
summary: "세그먼트 트리와 오프라인 쿼리, 정렬 5문제"
tags: [AtCoder]
draft: false        # true면 발행 제외
cover: ""           # 비우면 OG 이미지 자동 사용
---
```

| 필드 | 필수 | 설명 |
|---|---|---|
| `title` | ✅ | 글 제목 |
| `date` | ✅ | 발행일 (ISO 형식) |
| `summary` |  | 카드와 메타데이터에 사용. 카드에는 앞부분만 보이므로 배운 내용부터 씁니다 |
| `tags` |  | 문자열 배열. 아래 태그 규칙 참고 |
| `kind` |  | `article`(기본값) 또는 `solve-log`. 시리즈 소속과 별개로 아티클/풀이 로그 분류 |
| `draft` |  | `true` 시 빌드에서 제외 |
| `cover` |  | 커스텀 커버 이미지 경로 |

#### 태그 규칙

| 종류 | 쓰는 태그 | 예 |
|---|---|---|
| 출처 | 문제를 가져온 곳. 풀이 로그에만 붙인다 | `AtCoder`, `BOJ`, `JUNGOL`, `LeetCode` |
| 주제 | 글이 다루는 분야와 개념 | `알고리즘`, `CS`, `AWS`, `개발`, `그래프`, `DP` |

- `PS`는 쓰지 않는다. 풀이 글은 `kind: "solve-log"`로 구분한다.
- 약어는 영어(`BFS`, `DP`, `CI/CD`), 여러 단어로 된 개념은 한국어(`누적 합`, `다익스트라`, `자료 구조`)로 쓴다.
- 새 태그를 만들기 전에 `/blog/tags`에 같은 뜻의 태그가 있는지 먼저 확인한다.

### 3. MDX 본문 + 컴포넌트 사용

```mdx
## 풀이

<Callout type="info">
KMP 알고리즘 복습이 필요한 문제였다.
</Callout>

<ProblemMeta
  platform="AtCoder"
  link="https://atcoder.jp/contests/awc0073/tasks/awc0073_a"
  title="A - Lottery Number Matching"
  tags="data_structure"
/>

```cpp showLineNumbers
int main() {
    cout << "Hello" << endl;
}
```

<Complexity time="O(N log N)" space="O(N)" />
```

### 4. 발행

`main`은 PR과 필수 검사를 거쳐야 하므로 `npm run publish`가 그 과정을 대신합니다. [GitHub CLI](https://cli.github.com)가 필요하며 처음 한 번만 준비합니다.

```bash
winget install --id GitHub.cli   # Windows. 설치 후 새 터미널을 엽니다
gh auth login
```

`main`에서 `npm run publish`를 실행해 초안을 고르고 `y`를 입력하면 아래 순서로 진행합니다.

1. `post/<slug>` 브랜치에서 `draft: false`로 바꾸고 그 글만 커밋해 push
2. PR 생성 후 필수 검사를 최대 15분 대기
3. 통과하면 `main`에 머지하고 로컬 `main`을 최신으로 맞춤 → Vercel 배포가 끝나면 글이 보임

- 로컬 `main`이 `origin/main`과 다르거나 스테이징된 다른 파일이 있으면 시작하지 않습니다.
- 글에 쓴 이미지는 함께 올리지 않습니다. 커밋하지 않은 파일 목록이 나오면 빠진 이미지가 있는지 확인하세요.
- 검사가 실패하면 머지하지 않고 PR 주소와 다음에 할 일을 알려 줍니다.

### 5. 노트 추가

`content/notes/카테고리/제목.mdx` 형식. 폴더가 그대로 사이드바 카테고리가 됩니다.

```
content/notes/Graph/Dijkstra.mdx
→ /notes/Graph/Dijkstra
```

```yaml
---
title: "Dijkstra"
description: "인접 그래프 위에서 Dijkstra"
topics: ["dijkstra"]
aliases: ["다익스트라", "최단 경로"]
---
```

`topics`(문자열 배열)가 글의 알고리즘 태그와 겹치면 글에는 관련 노트, 노트에는 그 알고리즘을 쓴 글이 표시됩니다.
`aliases`(선택, 문자열 배열)에는 한글 이름이나 흔히 부르는 다른 이름을 적습니다. 검색(`Cmd+K`)은 `topics`와 `aliases`, 코드에 선언한 함수·타입 이름으로 노트를 찾습니다.

---

## 환경변수

`.env.local` 또는 Vercel 대시보드에서:

| 변수 | 기본값 | 설명 |
|---|---|---|
| `SITE_URL` | `https://inwooleeme.vercel.app` | OG 메타 / sitemap의 절대 URL |

코드에 fallback이 있어 미설정 시에도 동작하지만, 도메인 변경 시 환경변수만 바꾸면 됩니다.

---

## 배포

[Vercel](https://vercel.com)에 GitHub 연동 → push 자동 배포. 별도 설정 불필요.

빌드 명령: `npm run build` (sitemap 자동 생성)

## 자동 검사 (GitHub Actions)

[`CI` 워크플로](.github/workflows/ci.yml)는 `develop`, `main` 대상 PR과 두 브랜치에 대한 push에서 실행됩니다.
Node.js 24에서 npm 캐시를 사용하며, 같은 PR이나 브랜치에 새 변경이 올라오면 진행 중인 이전 검사를 취소합니다.

검사 순서는 다음과 같습니다.

```bash
npm ci
npm run lint
npm test
npm run build
npm run test:bundle
```

번들 검사는 빌드 결과를 사용해 About 페이지 용량, 헤더의 지연 로딩, 경로 탐색 페이지 생성을 확인합니다.
검사 실패 시 PR 머지를 차단하려면 GitHub 브랜치 보호 규칙에서 `Lint, test, build and bundle checks`를 필수 검사로 지정해야 합니다.
배포는 기존 Vercel 연동이 담당합니다.

---

## License

MIT (블로그 콘텐츠 제외 — 글은 저자 소유)
