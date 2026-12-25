/**
 * About 페이지 데이터.
 */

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
  metrics?: { label: string; before?: string; after: string }[]; // 측정한 성과
  highlights: string[]; // 첫 문장은 프로젝트 소개, 나머지는 한 일
  tech?: string[];
  links?: ProjectLink[];
  image?: string; // 카드 표지 이미지 (없으면 생략)
};

export const projects: Project[] = [
  {
    name: "MCP Assistant",
    meta: "2025 · 4인 팀 캡스톤",
    metrics: [
      { label: "응답 시간", before: "약 5초", after: "2초" },
      { label: "명령당 LLM 호출", before: "3회", after: "2회" },
    ],
    highlights: [
      "말로 시키면 PC를 대신 조작하는 비서. 캡스톤에서 AI 에이전트와 로컬 실행 서버를 맡았다.",
      "명령 하나에 5초가 걸려 단계별 시간을 직접 측정했다. 이미 정한 동작을 실행할 코드를 LLM이 매번 새로 쓰고 있었다.",
      "그 호출을 없애고 모델을 GPT-4에서 GPT-4.1 nano로 바꿨다. 응답 시간은 두 변경을 합친 값이고, 같은 명령 5회의 평균이다.",
      "구축 방안을 논문으로 발표해 한국정보기술학회 우수논문상을 받았다.",
    ],
    tech: ["Python", "FastAPI", "AutoGen", "OpenAI API", "Whisper"],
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
  },
  {
    name: "설비 모니터링 AI 진단 시스템",
    meta: "2026 · 6인 팀 프로젝트",
    highlights: [
      "설비 센서를 실시간으로 지켜보고, 이상 알람이 울리면 AI 에이전트가 원인을 진단하는 시스템.",
      "센서 데이터 생성기와 인프라를 맡았다. 프론트엔드는 팀원과 나눠 실시간 센서 차트와 알람 화면을 만들었다.",
      "팀원이 만든 AI 진단을 고도화했다. 증상이 비슷한 고장을 구분하게 하고, 고장 사례로 진단을 채점하는 도구를 만들었다.",
      "센서가 값이 바뀔 때만 보내면 '그대로'와 '끊김'이 똑같이 보인다. 둘을 구분하게 고쳤다.",
      "Kafka·Redis·PostgreSQL이 끊겨도 값이 사라지지 않게 디스크 버퍼와 재전송을 넣고, 실제로 끊어 보며 확인했다.",
    ],
    tech: ["Python", "Kafka", "PostgreSQL", "Redis", "FastAPI", "React", "TypeScript", "Docker", "Kubernetes", "GitHub Actions"],
  },
  {
    name: "AI 포트폴리오 챗봇",
    meta: "2026",
    highlights: [
      "내 포트폴리오를 대신 설명하는 챗봇. 이 페이지 오른쪽 아래 버튼으로 열 수 있다.",
      "포트폴리오 내용을 벡터로 저장해 두고, 질문과 관련된 부분을 찾아 답한다. 답에는 출처를 함께 보여 준다.",
      "앞선 대화를 기억해 이어지는 질문에도 답하고, 무엇을 물을지 모를 때를 위해 추천 질문을 띄운다.",
      "다른 사이트에도 붙일 수 있게 로더로 만들었다. 붙인 페이지의 다크·라이트 모드를 따라간다.",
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
  },
  {
    name: "분자 독성 예측",
    meta: "2026 · 데이터 탐색 5인, 모델링 개인",
    metrics: [
      { label: "F1 점수", before: "0.8181", after: "0.8381" },
      { label: "순위", after: "160명 중 약 34위" },
    ],
    highlights: [
      "분자의 구조와 물성으로 독성 여부를 분류하는 과제.",
      "변수 약 3,000개 중 대부분이 비어 있었다. 변수 그룹을 하나씩 빼며 비교해, 거의 비어 있는 그룹을 제거했다.",
      "같은 분자가 학습과 검증에 함께 들어가면 점수가 부풀려진다. 팀원들과 상의해 분자 골격(scaffold)을 기준으로 나눴다.",
      "여러 모델을 같은 조건에서 비교해 점수가 가장 좋은 모델을 골랐다.",
    ],
    tech: ["Random Forest", "ExtraTrees", "XGBoost", "LightGBM"],
  },
  {
    name: "SKOJ — SKALA 교육생용 온라인 저지",
    meta: "2026 · 공동 개발·문제 출제",
    metrics: [
      { label: "주당 등록 문제", before: "약 50개", after: "평균 350개" },
    ],
    highlights: [
      "SKALA 교육생이 문제를 풀고 자동 채점받는 사이트. 공동 개발했고, 출제와 검수는 혼자 맡았다.",
      "문제 하나를 만드는 데 걸리는 시간은 대부분 지문과 테스트 데이터에 들었다. 지문, 정답 코드, 데이터, 등록을 한 번에 처리하도록 AI로 자동화했다.",
      "AI가 틀리기 쉬운 DP와 그리디 문제는 직접 풀어 AI의 정답과 비교했다.",
    ],
  },
  {
    name: "NASDAQ 주가 데이터 시각화",
    meta: "2024–2026 · 4인 팀 프로젝트 → 개인 개선",
    metrics: [
      { label: "API 응답", before: "1.99MB", after: "263KB" },
      { label: "응답 시간", before: "약 2초", after: "0.15~0.49초" },
      { label: "JS 번들", before: "183KB", after: "99KB" },
    ],
    highlights: [
      "나스닥 일봉 11,125개를 캔들 차트로 보여 주는 웹 서비스. 데이터베이스 수업 과제로 시작했고 프론트엔드를 맡았다.",
      "데이터를 잘라 내는 대신 gzip으로 압축하고, 첫 요청 뒤에는 CDN이 응답하게 해 백엔드를 거치지 않는다.",
      "ApexCharts는 캔들마다 SVG 요소를 만들어 1만 개가 넘으면 느렸다. 캔버스에 그리는 lightweight-charts로 바꿨다.",
      "코사인·피어슨 유사도로 지금과 닮은 과거 구간을 찾는 기능을 더했다.",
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
  },
  {
    name: "개발자 소득 분석 파이프라인",
    meta: "2026 · 6인 팀 프로젝트",
    metrics: [
      { label: "테스트 R²", before: "0.5563", after: "0.5920" },
    ],
    highlights: [
      "AI 도구에 우호적인 개발자는 연봉이 다를까? Stack Overflow 2024 설문 65,437건을 17,535건으로 정리해 분석했다.",
      "우호 그룹의 평균 연봉이 $7,103 낮았다. 통계적으로는 유의했지만 효과크기(Cohen's d -0.114)가 작다는 점도 함께 적었다.",
      "국가·경력·직군 등을 넣은 RidgeCV 모델로 설명력을 높였고, 인과관계로 볼 수 없다는 한계를 밝혔다.",
      "전처리부터 리포트 생성까지 자동화하고, 조건별로 살펴보는 Dash 대시보드를 만들었다.",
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
  },
  {
    name: "개인 알고리즘·기술 블로그",
    meta: "2025–현재",
    metrics: [
      { label: "Lighthouse 모바일", before: "74점", after: "95점" },
      { label: "LCP", before: "12.2초", after: "2.9초" },
      { label: "전송량", before: "1.95MB", after: "361KB" },
    ],
    highlights: [
      "지금 보고 있는 이 블로그. Next.js와 MDX로 만들었다.",
      "처음에는 캔버스 애니메이션이 느린 원인이라고 생각했다. 실제로 재 보니 모든 페이지에서 미리 받던 폰트가 문제였다.",
    ],
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "MDX"],
    links: [
      { label: "GitHub", href: "https://github.com/InwooLeeme/blog", type: "github" },
      { label: "Page", href: "https://inwooleeme.vercel.app", type: "external" },
      { label: "성능 개선 기록", href: "/blog/lighthouse_mobile_performance", type: "post" },
      { label: "404 디버깅 기록", href: "/blog/nextjs_dynamic_params_decoding", type: "post" },
    ],
    image: "https://inwooleeme.github.io/assets/projects/BlogThumbnail.png",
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
