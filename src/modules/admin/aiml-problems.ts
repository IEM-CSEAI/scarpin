export const aimlDomain = {
  name: "AIML",
  slug: "aiml",
  description:
    "Build AI and machine learning solutions for intelligent retrieval, automation, and prediction.",
};

export const aimlProblems = [
  {
    referenceCode: "AIML-01",
    title: "Multimodal Industrial Knowledge Intelligence Platform",
    description:
      "Develop an AI-powered platform that enables industrial engineers to search and retrieve information from technical documents, equipment images, maintenance logs and historical failure reports. Combine multimodal embeddings, vector search, hybrid retrieval and Retrieval-Augmented Generation (RAG) to identify relevant maintenance procedures and similar equipment failures using natural-language queries or image inputs.",
  },
  {
    referenceCode: "AIML-02",
    title: "Agentic RAG for Autonomous Enterprise Operations",
    description:
      "Develop an agentic AI system capable of understanding enterprise operational queries, planning multi-step tasks, retrieving information from distributed knowledge repositories and executing approved workflows. Integrate vector search, hybrid retrieval, AI agents and tool-calling capabilities to deliver evidence-based recommendations and automate enterprise processes with appropriate human oversight.",
  },
  {
    referenceCode: "AIML-03",
    title: "GraphRAG-Based Supply Chain Risk Intelligence",
    description:
      "Build an intelligent supply-chain risk analysis platform that combines vector databases, knowledge graphs and structured operational data. Identify relationships between suppliers, manufacturers, logistics providers and inventory networks, retrieve historical disruption patterns and generate contextual insights to help organizations anticipate risks and recommend alternative operational strategies.",
  },
  {
    referenceCode: "AIML-04",
    title: "Video and Image Semantic Search for Industrial Safety",
    description:
      "Develop a multimodal AI solution that indexes industrial video footage, inspection images and safety reports into a searchable knowledge repository. Users should be able to search historical safety incidents using natural-language descriptions and retrieve relevant video segments, timestamps and visually similar events through semantic search and multimodal embeddings.",
  },
  {
    referenceCode: "AIML-06",
    title: "AI Agent Memory and Long-Term Knowledge Retrieval",
    description:
      "Develop an intelligent memory management framework for AI agents that can store, organize, retrieve and update knowledge across multiple interactions and workflows. Support episodic, semantic and procedural memory, temporal retrieval, vector search and knowledge graphs while managing outdated, duplicate and conflicting information to improve long-term agent performance.",
  },
  {
    referenceCode: "AIML-07",
    title: "Multimodal Geospatial Intelligence and Semantic Search",
    description:
      "Develop an AI-powered geospatial intelligence platform that analyzes satellite imagery, aerial photographs, maps and environmental datasets. Use multimodal embeddings, vector search and computer vision to identify geographical changes, retrieve visually similar locations and answer natural-language queries related to land use, infrastructure development and environmental monitoring.",
  },
  {
    referenceCode: "AIML-08",
    title: "Predictive Industrial Maintenance Using Sensor Intelligence",
    description:
      "Build an AI-driven predictive maintenance platform that processes real-time and historical sensor data, including vibration, temperature, acoustic and pressure measurements. Identify abnormal equipment behaviour, predict potential failures and use vector-based retrieval to identify similar historical incidents and recommend relevant maintenance procedures.",
  },
  {
    referenceCode: "AIML-09",
    title: "Autonomous Agricultural Intelligence and Crop Advisory System",
    description:
      "Develop an AI-powered agricultural assistant that uses crop images, environmental sensor data, weather information and agricultural knowledge repositories to identify crop diseases, detect nutrient deficiencies and recommend appropriate interventions. Integrate vision-language models, semantic retrieval and edge AI to provide contextual recommendations, including offline functionality for rural agricultural environments.",
  },
] as const;
