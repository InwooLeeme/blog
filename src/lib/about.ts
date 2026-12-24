/**
 * About 페이지 데이터.
 */

export const aboutSummary = [
  "알고리즘 문제 해결을 좋아하고, 그 사고방식을 웹/AI 도구 개발에 적용합니다.",
  "Next.js 기반 서비스와 MCP/LLM 에이전트 프로젝트를 만들고 있습니다.",
  "성능 개선, 자동화, 지식 기록에 관심이 많습니다.",
] as const;

/** 기술 스택 — 카테고리별 묶음 */
export type TechLevel = "main" | "used" | "learning";
export type TechItem = { name: string; level: TechLevel };
export type TechCategory = { category: string; items: TechItem[] };

export const techLevelLabels: Record<TechLevel, string> = {
  main: "주력",
  used: "실전 사용",
  learning: "탐색",
};

export const techStack: TechCategory[] = [
  {
    category: "Languages",
    items: [
      { name: "C++", level: "main" },
      { name: "TypeScript", level: "main" },
      { name: "JavaScript", level: "used" },
      { name: "Python", level: "used" },
      { name: "Java", level: "learning" },
      { name: "Rust", level: "learning" },
    ],
  },
  {
    category: "Frontend",
    items: [
      { name: "React", level: "main" },
      { name: "Next.js", level: "main" },
      { name: "Tailwind CSS", level: "used" },
      { name: "MDX", level: "used" },
      { name: "lightweight-charts", level: "used" },
      { name: "Tauri", level: "learning" },
    ],
  },
  {
    category: "Backend · AI",
    items: [
      { name: "FastAPI", level: "used" },
      { name: "MCP", level: "used" },
      { name: "LangGraph", level: "used" },
      { name: "LangChain.js", level: "used" },
      { name: "Google Gemini", level: "used" },
      { name: "SQLite", level: "used" },
      { name: "AutoGen", level: "learning" },
      { name: "Spring", level: "learning" },
    ],
  },
  {
    category: "Data",
    items: [
      { name: "Pandas", level: "learning" },
      { name: "Polars", level: "learning" },
      { name: "scikit-learn", level: "learning" },
    ],
  },
  {
    category: "Infra · Tooling",
    items: [
      { name: "Git", level: "used" },
      { name: "Docker", level: "used" },
      { name: "GitHub Actions", level: "used" },
      { name: "Vercel", level: "used" },
      { name: "AWS EKS", level: "learning" },
      { name: "Argo CD", level: "learning" },
    ],
  },
];

/** 학력·활동 */
export type TimelineLink = { label: string; href: string };
export type Education = { date: string; title: string; detail?: string; link?: TimelineLink };

export const education: Education[] = [
  { date: "2026.07–2026.12", title: "SK SKALA", detail: "수료" },
  {
    date: "2024.03–2025.12",
    title: "전북대학교 알고리즘 동아리 ALPS",
    detail: "매주 알고리즘 학습 및 문제 풀이, 코딩테스트 및 알고리즘 대회 대비",
  },
  { date: "2019.03–2026.08", title: "전북대학교 소프트웨어공학과" },
];

/** 수상 이력 */
export type Award = { date: string; title: string; detail?: string; link?: TimelineLink };

export const awards: Award[] = [
  {
    date: "2025",
    title: "한국정보기술학회 하계종합학술대회 대학생 논문경진대회",
    detail: "우수논문상 · 「MCP 기반 PC용 개인 음성 비서 시스템 구축 방안」",
    link: { label: "관련 프로젝트 글", href: "/blog/mcp_assistant" },
  },
  {
    date: "2025",
    title: "ICPC 전북대학교 예선 경시대회",
    detail: "금상 · 전년도에 이어 참가"
  },
  {
    date: "2024",
    title: "ICPC 전북대학교 예선 경시대회",
    detail: "금상 · 팀 기반 알고리즘 경시대회"
  },
  {
    date : "2024",
    title: "전남대학교 소프트웨어중심대학 제7회 SW프로그래밍 경진대회(호남•제주권)",
    detail: "장려상 · 알고리즘 문제 해결 역량을 평가받은 권역 대회"
  }
];

/** 대회 참가 이력 */
export type Competition = { date: string; name: string; result?: string; link?: TimelineLink };

export const competitions: Competition[] = [
  {
    date: "2025",
    name: "UCPC 예선",
    result: "135th · 꾸준히 참가한 알고리즘 대회"
  },
  {
    date: "2024",
    name: "UCPC 예선",
    result: "132nd · 팀 대회 경험 확장"
  },
  {
    date: "2022",
    name: "UCPC 예선",
    result: "240th · 알고리즘 대회 참가 기록"
  }
];

/** 알고리즘 대회 출제 및 운영 */
export type ContestWork = { date: string; title: string; detail?: string; link?: TimelineLink };

export const contestWorks: ContestWork[] = [
  {
    date: "2026",
    title: "전북대학교 알고리즘 경진대회",
    detail: "출제 · 운영 · 문제 조건, 예외 케이스, 채점 데이터, 대회 난이도 검토",
  },
  {
    date: "2025",
    title: "전북대학교 알고리즘 경진대회",
    detail: "출제 · 운영 · 문제 조건, 예외 케이스, 채점 데이터 검토",
  },
  {
    date: "2024",
    title: "전북대학교 알고리즘 경진대회",
    detail: "출제 · 운영 · 참가자가 풀 수 있는 난이도와 검증 가능한 풀이를 함께 고민",
  }
];

/** 프로젝트 */
export type ProjectLink = {
  label: string;
  href: string;
  type?: "github" | "external" | "post"; // post = 사이트 내부 블로그 글
};

export type Project = {
  name: string;
  meta?: string; // 연도·구분 등 작은 메타 텍스트 (링크와 중복되는 URL은 넣지 않음)
  highlights: string[]; // 불릿 설명
  tech?: string[];
  links?: ProjectLink[];
  image?: string; // 카드 상단 커버 이미지 (없으면 생략)
  accent?: string; // 카드 시그니처 색 (hex)
};

export const projects: Project[] = [
  {
    name: "MCP Assistant",
    meta: "2025–2026 · 4인 팀 캡스톤 → 개인 업그레이드",
    highlights: [
      "MCP 기반 PC 제어 에이전트 — 자연어 명령을 LLM이 해석해 실제 OS 조작 수행",
      "판단(Agent)과 실행(MCP 서버) 분리 — 서버는 다른 클라이언트에서도 재사용 가능",
      "프로그램 실행·URL/유튜브 재생·미디어 제어·폴더 열기를 mcp_servers.json 등록만으로 확장, 처리 과정은 SSE로 실시간 스트리밍",
      "planner·executor·selector 3단계에서 planner 단독 실행으로 단순화 — 순서가 고정된 구간에 매번 LLM을 물을 필요가 없다고 판단, 명령당 Gemini 호출 3회→1회 감소",
      "McpPool 도입으로 서버 접속·도구 라우팅을 앱 기동 시 1회만 수행하도록 캐싱",
      "도구 응답이 대화 기록에 누적돼 다음 계획에 지시처럼 오인될 수 있음을 확인, planner 프롬프트에 프롬프트 인젝션 방어 추가",
      "Tauri + PyInstaller 데스크톱 패키징, 사이드바 기반 대화 기억 기능 추가",
    ],
    tech: ["Next.js", "TypeScript", "Tauri", "Rust", "FastAPI", "Python", "AutoGen", "Google Gemini", "yt-dlp"],
    links: [
      {
        label: "GitHub",
        href: "https://github.com/InwooLeeme/mcp-assistant",
        type: "github",
      },
      {
        label: "논문 보기",
        href: "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12288718",
        type: "external",
      },
      { label: "구현 기록", href: "/blog/mcp_assistant", type: "post" },
    ],
    image: "https://inwooleeme.github.io/assets/projects/mcp_assistant_demo.png",
    accent: "#0891b2",
  },
  {
    name: "TMI — 회전기계 진단 에이전트",
    meta: "2026 · 6인 팀 프로젝트 → 개인 개선",
    highlights: [
      "가상 정유·석유화학 단지의 센서 135개를 1초마다 감시하고, 이상 알람을 AI 에이전트가 진단하는 설비 모니터링 시스템",
      "센서 데이터 생성기와 Infra/DevOps를 맡고, 실시간 센서 차트·알람 화면 등 프론트엔드를 팀원과 나눠 구현",
      "Kafka로 센서 값을 받아 알람을 판정하고 PostgreSQL·Redis에 전달하는 처리기 구현 — 원본 데이터의 알람 138건과 모두 일치",
      "값이 바뀔 때만 오는 센서 입력에서 '값 유지'와 '센서 끊김'을 구분하도록 개선 — 1시간 집계가 정상인 센서 135개 중 1개→133개",
      "Kafka·Redis·PostgreSQL이 끊겨도 값이 사라지지 않도록 디스크 버퍼와 재전송을 추가하고, 실제 장애를 만들어 검증",
      "매초 DB를 조회하던 작업을 PostgreSQL LISTEN/NOTIFY로 바꾸고, 결과가 같은 진단에서는 LLM 호출 생략",
    ],
    tech: ["Python", "Kafka", "PostgreSQL", "Redis", "FastAPI", "React", "TypeScript", "ECharts", "Docker", "Kubernetes", "GitHub Actions"],
    accent: "#4f46e5",
  },
  {
    name: "AI 포트폴리오 챗봇",
    meta: "2026",
    highlights: [
      "포트폴리오를 대화형으로 소개하는 RAG 챗봇 (LangChain.js + Google Gemini)",
      "포트폴리오 내용을 벡터로 사전 저장하고, 질문과 관련된 부분을 검색해 답변 생성",
      "이전 대화를 기억해 후속 질문의 맥락 유지, 답변 스트리밍 및 근거 출처 표시",
      "질문거리가 없을 때를 위한 추천 질문 제공",
      "다른 사이트에 임베드 가능한 first-party 로더로 구현 — 사이트 전역 플로팅 버튼으로 모달 오픈",
      "부모 페이지의 다크/라이트 테마를 postMessage로 수신해 새로고침 없이 실시간 동기화",
    ],
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "LangChain.js", "Google Gemini"],
    links: [
      {
        label: "GitHub",
        href: "https://github.com/InwooLeeme/portfolio-chatbot",
        type: "github",
      },
      {
        label: "Page",
        href: "https://portfolio-chatbot-six-theta.vercel.app",
        type: "external",
      },
    ],
    accent: "#7c3aed",
  },
  {
    name: "분자 독성 예측",
    meta: "2026 · 6인 팀 프로젝트",
    highlights: [
      "분자의 구조·물성 데이터로 독성 여부를 분류",
      "특성과 모델(RF, ExtraTrees, XGBoost, LightGBM)을 비교하고 최종 노트북 작성",
      "데이터 누수를 막기 위해 scaffold 기반으로 학습·검증 데이터 분할",
      "RF + ExtraTrees 앙상블로 F1 0.8483",
    ],
    tech: ["Random Forest", "ExtraTrees", "XGBoost", "LightGBM"],
    accent: "#0d9488",
  },
  {
    name: "SKOJ — SKALA 교육생용 온라인 저지",
    meta: "2026 · 공동 개발·문제 출제",
    highlights: [
      "SKALA 교육생을 위한 온라인 저지를 공동 개발",
      "지문·정답 풀이·테스트 데이터·검수를 포함해 약 350문제 출제",
      "AI를 활용한 워크플로로 문제 생성과 업로드를 자동화해 처리량을 약 2배로 향상",
    ],
    accent: "#d97706",
  },
  {
    name: "NASDAQ 주가 데이터 시각화",
    meta: "2024–2026 · 4인 팀 프로젝트 → 개인 개선",
    highlights: [
      "나스닥 일봉 11,125개를 캔들스틱으로 시각화하는 웹 서비스 — 데이터베이스 수업 실습으로 시작, React 기반 프론트엔드 담당",
      "데이터 절단 대신 gzip 압축을 선택 — 핵심 기능을 유지하면서 API 응답 1.99MB→263KB, 응답 시간 약 2초→0.15~0.49초로 개선",
      "서버리스 콜드 스타트가 남는 메모리 캐시 대신 CDN 엣지 캐싱을 선택, 첫 요청 이후 백엔드를 거치지 않도록 구성",
      "ApexCharts는 캔들마다 SVG 엘리먼트를 생성해 1만 개 이상에서 구조적으로 느림 → 캔버스 기반 lightweight-charts로 교체, JS 번들 183KB→99KB(gzip) 동반 감소",
      "코사인·피어슨 유사도로 기준 구간과 닮은 과거 구간을 찾는 패턴 분석 추가",
      "백엔드를 API 전용으로 분리하고 프론트엔드를 Vercel에 배포",
    ],
    tech: ["React", "JavaScript", "lightweight-charts", "FastAPI", "SQLite", "Vercel"],
    links: [
      {
        label: "GitHub",
        href: "https://github.com/InwooLeeme/database-nasdaq",
        type: "github",
      },
      {
        label: "Page",
        href: "https://database-nasdaq-dyb7.vercel.app/",
        type: "external"
      },
      { label: "개선 기록", href: "/blog/nasdaq_pattern_chart", type: "post" },
    ],
    image: "https://inwooleeme.github.io/assets/projects/database-nasdaq-page.png",
    accent: "#059669",
  },
  {
    name: "개발자 소득 분석 파이프라인",
    meta: "2026 · 6인 팀 프로젝트",
    highlights: [
      "Stack Overflow 2024 개발자 설문 원본 65,437건을 전처리해 17,535건으로 \"AI 도구에 우호적인 개발자는 연봉이 다른가\"를 분석한 재현 가능한 End-to-End 파이프라인",
      "AI 우호 그룹의 평균 연봉이 그 외 그룹보다 $7,103 낮았으며, Welch's t-test에서는 유의했지만 Cohen's d는 -0.114로 효과크기가 작음을 함께 제시",
      "국가·경력·직군·학력·조직 규모·근무 형태·연령을 포함한 RidgeCV 확장 모델로 테스트 R²를 0.5563에서 0.5920으로 개선하고 인과관계로 단정할 수 없는 한계 명시",
      "Pandas·Polars의 로딩·필터·집계 성능을 비교하고 shape와 관심 컬럼 결측치 집계의 일치를 확인했으며, 전처리부터 마크다운 리포트 생성까지 0~8단계 모듈로 자동화",
      "국가·경력·직군·AI 태도 필터와 KPI·Plotly 차트를 제공하는 Dash 대시보드를 구축하고 Docker Compose·Gunicorn 실행 환경 구성",
    ],
    tech: [
      "Python",
      "Pandas",
      "Polars",
      "NumPy",
      "SciPy",
      "scikit-learn",
      "Seaborn",
      "Matplotlib",
      "Plotly Dash",
      "pytest",
      "Ruff",
      "Docker",
      "Gunicorn",
    ],
    links: [
      {
        label: "GitHub",
        href: "https://github.com/InwooLeeme/adult-income-analysis-pipeline",
        type: "github",
      },
    ],
    accent: "#2563eb",
  },
  {
    name: "개인 알고리즘·기술 블로그",
    meta: "2025–현재",
    highlights: [
      "Next.js + MDX 기반 알고리즘·개발 블로그 구축",
      "Lighthouse 모바일 Performance 74→95점 개선 (LCP 12.2초→2.9초, 전송량 1.95MB→361KB)",
      "캔버스 애니메이션을 병목으로 오진했으나 실제 트레이스 측정으로 전역 폰트 preload가 원인임을 확인해 수정",
      "다크모드·스크롤 등장·페이지 전환 인터랙션 적용",
      "Vercel 정적 호스팅",
    ],
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "MDX"],
    links: [
      { label: "GitHub", href: "https://github.com/InwooLeeme/blog", type: "github" },
      { label: "Page", href: "https://inwooleeme.vercel.app", type: "external" },
      { label: "성능 개선 기록", href: "/blog/lighthouse_mobile_performance", type: "post" },
      { label: "404 디버깅 기록", href: "/blog/nextjs_dynamic_params_decoding", type: "post" },
    ],
    image: "https://inwooleeme.github.io/assets/projects/BlogThumbnail.png",
    accent: "#f43f5e",
  },
];

/** 자격증 — nameEn은 선택(영문명) */
export type Certification = {
  date: string;
  name: string;
  nameEn?: string;
  issuer?: string;
  link?: TimelineLink;
};

export const certifications: Certification[] = [
  {
    date: "2026.12",
    name: "SQL 개발자 SQLD",
    nameEn: "SQL Developer",
    issuer: "한국데이터산업진흥원",
  },
  {
    date: "2026.03.06",
    name: "데이터분석 준전문가 ADsP",
    nameEn: "Advanced Data Analytics Semi-Professional",
    issuer: "한국데이터산업진흥원",
  },
  {
    date: "2025.12.24",
    name: "정보처리기사",
    issuer: "한국산업인력공단",
  },
  {
    date: "2025.10.31",
    name: "한국사능력검정시험 1급",
    nameEn: "Korean History Proficiency Test (Advanced Level, Grade 1)",
    issuer: "국사편찬위원회",
  },
];
