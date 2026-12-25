/**
 * About 페이지 데이터 — 영어판. 구조는 about.ts(한국어판)와 1:1 대응.
 */

import type {
  Award,
  Certification,
  Competition,
  ContestWork,
  Education,
  Project,
  TechLevel,
} from "./about";

export const techLevelLabels: Record<TechLevel, string> = {
  main: "Primary",
  used: "Hands-on",
  learning: "Exploring",
};

export const education: Education[] = [
  { date: "2026.07–2026.12", title: "SK SKALA", detail: "Completed" },
  {
    date: "2024.03–2025.12",
    title: "Jeonbuk National University Algorithm Club ALPS",
    detail: "Weekly algorithm study and problem solving; preparing for coding tests and algorithm contests",
  },
  { date: "2019.03–2026.08", title: "Jeonbuk National University, Dept. of Software Engineering" },
];

export const awards: Award[] = [
  {
    date: "2025",
    title: "KIIT Summer Conference Undergraduate Paper Competition",
    detail: "Best Paper Award · “Building an MCP-based Personal Voice Assistant System for PC”",
    link: { label: "Related project post", href: "/blog/mcp_assistant" },
  },
  {
    date: "2025",
    title: "ICPC Jeonbuk National University Preliminary Contest",
    detail: "Gold Prize · Participated again following the previous year",
  },
  {
    date: "2024",
    title: "ICPC Jeonbuk National University Preliminary Contest",
    detail: "Gold Prize · Team-based algorithm contest",
  },
  {
    date: "2024",
    title: "7th SW Programming Contest, Chonnam National University SW-Centered University (Honam·Jeju)",
    detail: "Encouragement Award · Regional contest evaluating algorithmic problem-solving",
  },
];

export const competitions: Competition[] = [
  {
    date: "2025",
    name: "UCPC Preliminary",
    result: "135th · A contest I keep coming back to",
  },
  {
    date: "2024",
    name: "UCPC Preliminary",
    result: "132nd · Expanding team contest experience",
  },
  {
    date: "2022",
    name: "UCPC Preliminary",
    result: "240th · Algorithm contest participation record",
  },
];

export const contestWorks: ContestWork[] = [
  {
    date: "2026",
    title: "Jeonbuk National University Algorithm Contest",
    detail: "Problem setting · Operations · Reviewing constraints, edge cases, judge data, and overall difficulty",
  },
  {
    date: "2025",
    title: "Jeonbuk National University Algorithm Contest",
    detail: "Problem setting · Operations · Reviewing constraints, edge cases, and judge data",
  },
  {
    date: "2024",
    title: "Jeonbuk National University Algorithm Contest",
    detail: "Problem setting · Operations · Balancing solvable difficulty with verifiable solutions",
  },
];

export const projects: Project[] = [
  {
    name: "MCP Assistant",
    meta: "2025 · 4-person capstone",
    metrics: [
      { label: "Response time", before: "~5s", after: "2s" },
      { label: "LLM calls per command", before: "3", after: "2" },
    ],
    highlights: [
      "An assistant that operates a PC from spoken commands. I owned the AI agent and the local execution server in the capstone.",
      "Each command took 5 seconds, so I timed every stage. The LLM was rewriting code for actions that had already been decided.",
      "I removed that call and moved from GPT-4 to GPT-4.1 nano. The response time reflects both changes, averaged over 5 runs of the same command.",
      "The design became a paper that won an Excellent Paper Award from KIIT.",
    ],
    tech: ["Python", "FastAPI", "AutoGen", "OpenAI API", "Whisper"],
    links: [
      {
        label: "GitHub",
        href: "https://github.com/InwooLeeme/mcp-assistant",
        type: "github",
      },
      {
        label: "View paper",
        href: "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12288718",
        type: "external",
      },
      { label: "Build log", href: "/blog/mcp_assistant", type: "post" },
    ],
  },
  {
    name: "AI Diagnosis System for Equipment Monitoring",
    meta: "2026 · 6-person team project",
    highlights: [
      "A system that watches equipment sensors in real time and has an AI agent diagnose the cause when an alarm fires.",
      "I owned the sensor data generator and the infrastructure, and shared the frontend work on live sensor charts and alarm views.",
      "I improved the AI diagnosis a teammate had started: it now separates faults with similar symptoms, and a tool scores it against fault cases.",
      "When sensors only report changes, an unchanged value looks the same as a dead sensor. I made the two distinguishable.",
      "Disk buffering and redelivery keep values through Kafka, Redis, and PostgreSQL outages. I checked this by actually cutting the connections.",
    ],
    tech: ["Python", "Kafka", "PostgreSQL", "Redis", "FastAPI", "React", "TypeScript", "Docker", "Kubernetes", "GitHub Actions"],
  },
  {
    name: "AI Portfolio Chatbot",
    meta: "2026",
    highlights: [
      "A chatbot that explains my portfolio for me. Open it with the button at the bottom right of this page.",
      "Portfolio content is stored as vectors; it finds the parts related to a question, answers from them, and shows the sources.",
      "It remembers earlier turns for follow-up questions and suggests questions when you don't know what to ask.",
      "It ships as a loader that other sites can embed, and follows the host page's dark or light theme.",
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
    name: "Molecular Toxicity Prediction",
    meta: "2026 · 5-person exploration, individual modeling",
    metrics: [
      { label: "F1 score", before: "0.8181", after: "0.8381" },
      { label: "Rank", after: "about 34th of 160" },
    ],
    highlights: [
      "A task to classify toxicity from a molecule's structure and properties.",
      "Most of the roughly 3,000 features were empty. I compared feature groups by leaving them out one at a time and dropped the nearly empty one.",
      "Scores inflate when the same molecule lands in both training and validation, so with teammates we split the data by scaffold.",
      "I compared several models under the same conditions and picked the one with the best score.",
    ],
    tech: ["Random Forest", "ExtraTrees", "XGBoost", "LightGBM"],
  },
  {
    name: "SKOJ — Online Judge for SKALA Trainees",
    meta: "2026 · Co-developer & problem setter",
    metrics: [
      { label: "Problems added per week", before: "~50", after: "350 on average" },
    ],
    highlights: [
      "A site where SKALA trainees solve problems and get judged automatically. I co-developed it and handled problem setting and review alone.",
      "Most of the time per problem went into statements and test data, so I automated statements, solutions, data, and upload in one AI workflow.",
      "For DP and greedy problems, where AI often slips, I solved them myself and compared the answers.",
    ],
  },
  {
    name: "NASDAQ Stock Data Visualization",
    meta: "2024–2026 · 4-person team project → solo improvements",
    metrics: [
      { label: "API response", before: "1.99MB", after: "263KB" },
      { label: "Response time", before: "~2s", after: "0.15–0.49s" },
      { label: "JS bundle", before: "183KB", after: "99KB" },
    ],
    highlights: [
      "A web service that draws 11,125 NASDAQ daily candles. It began as a database course project, and I owned the frontend.",
      "Instead of cutting data I compressed it with gzip, and after the first request a CDN answers without touching the backend.",
      "ApexCharts creates an SVG element per candle and slowed down past 10,000, so I switched to the canvas-based lightweight-charts.",
      "I added a search for past ranges that resemble the current one, using cosine and Pearson similarity.",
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
        type: "external",
      },
      { label: "Rebuild log", href: "/blog/nasdaq_pattern_chart", type: "post" },
    ],
    image: "https://inwooleeme.github.io/assets/projects/database-nasdaq-page.png",
  },
  {
    name: "Developer Income Analysis Pipeline",
    meta: "2026 · 6-person team project",
    metrics: [
      { label: "Test R²", before: "0.5563", after: "0.5920" },
    ],
    highlights: [
      "Do developers who favor AI tools earn differently? We cleaned 65,437 Stack Overflow 2024 survey responses into 17,535 and analyzed them.",
      "The favorable group earned $7,103 less on average. It was statistically significant, but we also reported how small the effect was (Cohen's d -0.114).",
      "A RidgeCV model with country, experience, role, and more explained the data better, and we stated that it does not show causation.",
      "Everything from preprocessing to the report is automated, with a Dash dashboard for filtering the results.",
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
    name: "Personal Algorithm & Dev Blog",
    meta: "2025–present",
    metrics: [
      { label: "Mobile Lighthouse", before: "74", after: "95" },
      { label: "LCP", before: "12.2s", after: "2.9s" },
      { label: "Transfer size", before: "1.95MB", after: "361KB" },
    ],
    highlights: [
      "The blog you are reading, built with Next.js and MDX.",
      "I first blamed a canvas animation for the slow load. Measuring showed the real cause was a font preloaded on every page.",
    ],
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "MDX"],
    links: [
      { label: "GitHub", href: "https://github.com/InwooLeeme/blog", type: "github" },
      { label: "Page", href: "https://inwooleeme.vercel.app", type: "external" },
      { label: "Performance write-up", href: "/blog/lighthouse_mobile_performance", type: "post" },
      { label: "Debugging write-up", href: "/blog/nextjs_dynamic_params_decoding", type: "post" },
    ],
    image: "https://inwooleeme.github.io/assets/projects/BlogThumbnail.png",
  },
];

export const certifications: Certification[] = [
  {
    date: "2026.12",
    name: "SQLD (SQL Developer)",
    issuer: "Korea Data Agency",
  },
  {
    date: "2026.03.06",
    name: "ADsP (Advanced Data Analytics Semi-Professional)",
    issuer: "Korea Data Agency",
  },
  {
    date: "2025.12.24",
    name: "Engineer Information Processing",
    issuer: "Human Resources Development Service of Korea",
  },
  {
    date: "2025.10.31",
    name: "Korean History Proficiency Test (Advanced Level, Grade 1)",
    issuer: "National Institute of Korean History",
  },
];
