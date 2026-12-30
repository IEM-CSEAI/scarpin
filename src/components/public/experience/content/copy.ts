import { portalEntryPointsOpen } from "../config/event";

export const tracks = [
  {
    title: "AIML",
    subtitle: "Predictive Systems & Neural Enchantments",
    description:
      "Develop AI/ML solutions for automation, insights, and smarter decision-making processes.",
    brief:
      "Design models, agents, and intelligent workflows that turn raw multimodal data into reliable real-world decisions across campuses, industry, or everyday life.",
    pillars: [
      "Model accuracy & latency",
      "Real-world usability",
      "Explainability & safety",
    ],
    relic: 0,
    guardian: "owl",
  },
  {
    title: "Cybersecurity",
    subtitle: "Secure Systems & Digital Trust",
    description:
      "Build defensive tools that protect people, applications, and data.",
    brief:
      "Help teams detect suspicious activity, reduce exposure, or verify that access policies are enforced.",
    pillars: ["Risk reduction", "Clarity for operators", "Privacy by design"],
    relic: 6,
    guardian: "wolf",
  },
  {
    title: "Blockchain",
    subtitle: "Decentralized Trust & Ledger Protocols",
    description:
      "Create decentralized applications promoting security, transparency, and user empowerment.",
    brief:
      "Engineer verifiable smart contracts and tamper-evident protocols where users retain full custody of their identity, credentials, and digital assets.",
    pillars: [
      "Contract security & gas craft",
      "Frictionless wallet UX",
      "Verifiable transparency",
    ],
    relic: 1,
    guardian: "dragon",
  },
  {
    title: "Robotics & IoT",
    subtitle: "Connected Devices & Intelligent Machines",
    description:
      "Build robots and connected devices that can sense and respond to their surroundings.",
    brief:
      "Prototype a physical system with actionable telemetry and safe behavior when a sensor or network link fails.",
    pillars: [
      "Hardware reliability",
      "Useful automation",
      "Quality of the live demo",
    ],
    relic: 3,
    guardian: "stag",
  },
  {
    title: "Product and SaaS Innovation",
    subtitle: "Software Products & Services",
    description:
      "Turn a well-defined user problem into a usable product or SaaS prototype.",
    brief:
      "Validate a workflow, then build a product that helps users complete it with less effort and makes the outcome measurable.",
    pillars: [
      "Evidence of user need",
      "Usability",
      "Product and delivery quality",
    ],
    relic: 2,
    guardian: "fox",
  },
  {
    title: "Cloud, DevOps & DevEx",
    subtitle: "Cloud Delivery & Developer Experience",
    description:
      "Make software easier to build, release, and operate in the cloud.",
    brief:
      "Create deployable infrastructure, improve delivery workflows, or remove friction from the day-to-day work of developers.",
    pillars: ["Reliability", "Repeatability", "Developer experience"],
    relic: 4,
    guardian: "alchemist",
  },
  {
    title: "Open Innovation",
    subtitle: "Cross-Disciplinary Software & Hardware",
    description:
      "Create collaborative solutions addressing diverse challenges across various industries.",
    brief:
      "Unite embedded hardware, robotics, sustainability tools, and software ingenuity to tackle unconventional problems beyond rigid category boundaries.",
    pillars: [
      "Original problem framing",
      "Hardware/software craft",
      "Measurable community value",
    ],
    relic: 5,
    guardian: "phoenix",
  },
] as const;

export const questions = [
  [
    "Who can participate in InnoFusion 4.0?",
    "Eligibility details are awaiting confirmation.",
  ],
  [
    "How do I register for the event?",
    portalEntryPointsOpen
      ? "Use Register to complete event registration on the partner platform. Then return here to browse challenges and use your portal account to form a team and submit your idea."
      : "Registration is starting soon. Check this page for the opening announcement.",
  ],
  [
    "Is participation individual or team-based?",
    "Teams can have up to four members, including the team leader.",
  ],
  [
    "What are the available tracks?",
    `${tracks.map((track) => track.title).join(" · ")}.${portalEntryPointsOpen ? " Browse the challenge catalogue for published problem statements." : ""}`,
  ],
  [
    "Is there a registration fee?",
    "Registration fees have yet to be confirmed.",
  ],
  [
    "What should participants bring?",
    "The packing list will be announced here.",
  ],
  [
    "How will the winners be selected?",
    "Judging criteria are awaiting confirmation.",
  ],
  [
    "Where will the event take place?",
    "University of Engineering and Management (UEM), New Town, Kolkata. Open Directions in the venue section for the Google Maps location.",
  ],
];
