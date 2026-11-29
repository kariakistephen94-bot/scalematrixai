// Content for /training, taken from the AI Engineering & Automation Masterclass blueprint.
// Only student-facing material lives here; internal planning (pricing hypotheses, KPIs,
// launch plan, operations) is deliberately left out.

export const COMMUNITY_URL =
  "https://chat.whatsapp.com/IUecjwW8A5w7CRAObwoory?s=cl&p=a&iam=2";

export const REGISTER_PATH = "/training/register";
export const REGISTRATION_OPEN = false;

export const START_DATE = "December 1";

export const TRAINING_TITLE = "Free 5-Week AI Automation & Engineering Class";
export const TRAINING_DESCRIPTION =
  "Starts December 1. Go from AI beginner to building practical AI-powered solutions. A free, hands-on 5-week class covering AI fundamentals, prompting, n8n automation, APIs and webhooks. It is the foundation of the 24-week AI Engineering & Automation Masterclass.";

export const FACTS = [
  { value: "5", unit: "weeks", label: "Free foundation class" },
  { value: "5", unit: "projects", label: "One working build every week" },
  { value: "4–6", unit: "hrs / day", label: "Recommended commitment" },
  { value: "24", unit: "weeks", label: "Full masterclass, if you continue" },
];

export const FREE_WEEKS = [
  {
    week: 1,
    title: "AI Fundamentals",
    summary: "AI concepts, LLMs and real-world use cases.",
    topics: [
      "What AI, machine learning, deep learning and generative AI mean in practical terms.",
      "How LLMs work at a high level: tokens, context windows, inference and model limitations.",
      "Compare ChatGPT, Claude, Gemini and open models, and choose models for different tasks.",
      "Use cases across sales, customer support, operations, education and professional services.",
      "Habits for evaluating outputs, checking facts and protecting sensitive data.",
    ],
    project: "AI Research Assistant",
    projectNote:
      "A prompt-driven assistant that researches a topic, organises findings and produces a structured brief.",
  },
  {
    week: 2,
    title: "Prompting & AI-Assisted Building",
    summary: "Prompt structure, useful assistants and AI coding tools.",
    topics: [
      "Prompt structure: role, task, context, constraints, examples and output format.",
      "Structured outputs, JSON, tool use and prompt iteration.",
      "Working with files and long context; reusable prompt templates.",
      "Use AI coding assistants to understand, generate, debug and refactor code.",
      "Break a business problem into a workflow and define what stays human-reviewed.",
    ],
    project: "AI Business Assistant",
    projectNote:
      "A practical assistant for a business task you choose, with clear inputs and structured outputs.",
  },
  {
    week: 3,
    title: "n8n Automation",
    summary: "Workflows, triggers, integrations and task automation.",
    topics: [
      "Install and configure n8n locally or in a hosted environment.",
      "Workflows, nodes, credentials, triggers and execution history.",
      "Expressions, variables, JSON and data mapping.",
      "Schedules, forms, email and app integrations.",
      "Debug failed executions and build workflows that can be safely re-run.",
    ],
    project: "Email & Admin Automation",
    projectNote: "Automate a repetitive email or administrative process.",
  },
  {
    week: 4,
    title: "APIs, Webhooks & AI",
    summary: "Connect services, receive events and add AI to workflows.",
    topics: [
      "HTTP methods, endpoints, headers, authentication and status codes.",
      "Connect services using API keys and OAuth where appropriate.",
      "Receive events with webhooks and transform incoming payloads.",
      "Connect an LLM to n8n; add classification, extraction and drafting steps.",
      "Add error handling, logging and human approval where needed.",
    ],
    project: "Lead Enrichment Workflow",
    projectNote: "Capture a lead, enrich its details and store a clean record.",
  },
  {
    week: 5,
    title: "Business Automation",
    summary:
      "Build and showcase an AI lead qualification and follow-up system.",
    topics: [
      "Map a business process from trigger to outcome.",
      "Build lead qualification, routing and follow-up workflows.",
      "Add delays, conditions, retries, notifications and handoff to a human.",
      "Measure time saved, response speed and workflow reliability.",
      "Present a working demo and explain the business value.",
    ],
    project: "AI Lead Qualification & Follow-up System",
    projectNote:
      "Your foundation showcase: a working system you demo at the end of the class.",
  },
];

export const RHYTHM = [
  {
    day: "Mon",
    activity: "Recorded lessons",
    output: "Notes and practice tasks.",
  },
  {
    day: "Tue",
    activity: "Live teaching",
    output: "Concepts, demos and Q&A.",
  },
  { day: "Wed", activity: "Live coding", output: "Build a project feature." },
  {
    day: "Thu",
    activity: "Independent assignment",
    output: "Submit a project milestone.",
  },
  {
    day: "Fri",
    activity: "Review and mentorship",
    output: "Feedback, fixes and next steps.",
  },
];

export const PHASES = [
  {
    phase: 1,
    name: "Foundation",
    weeks: "Weeks 1–5",
    access: "Free",
    focus: "AI fundamentals, prompting, APIs, AI-assisted coding and n8n.",
    modules: FREE_WEEKS.map(({ week, title, project }) => ({
      week,
      title,
      project,
    })),
  },
  {
    phase: 2,
    name: "Professional AI Engineering Core",
    weeks: "Weeks 6–10",
    access: "Paid",
    focus: "Python, APIs, LLM development, agents, RAG and automation.",
    modules: [
      {
        week: 6,
        title: "Python Foundations for AI Engineers",
        project: "Python Lead Manager",
      },
      {
        week: 7,
        title: "Python APIs, Web Data & Async",
        project: "Lead Research & Enrichment App",
      },
      {
        week: 8,
        title: "LLM Application Development",
        project: "AI Business Assistant (Python)",
      },
      {
        week: 9,
        title: "AI Agents & Tool Use",
        project: "AI Research Agent",
      },
      {
        week: 10,
        title: "RAG & Multi-Agent Foundations",
        project: "Multi-Agent Business Workflow",
      },
    ],
  },
  {
    phase: 3,
    name: "Full-Stack AI Engineering",
    weeks: "Weeks 11–16",
    access: "Paid",
    focus:
      "FastAPI, databases, Next.js, authentication, deployment and voice AI.",
    modules: [
      {
        week: 11,
        title: "Backend Development with FastAPI",
        project: "AI CRM Backend",
      },
      {
        week: 12,
        title: "Databases & Authentication",
        project: "CRM Data Layer",
      },
      {
        week: 13,
        title: "Frontend Development with Next.js",
        project: "CRM Frontend",
      },
      {
        week: 14,
        title: "Full-Stack Integration",
        project: "Full-Stack AI CRM",
      },
      {
        week: 15,
        title: "Deployment, Docker & Production Basics",
        project: "Deployed AI CRM",
      },
      {
        week: 16,
        title: "Voice AI & Conversational Interfaces",
        project: "AI Voice Receptionist",
      },
    ],
  },
  {
    phase: 4,
    name: "Advanced AI Systems",
    weeks: "Weeks 17–20",
    access: "Paid",
    focus: "Production RAG, multi-agent systems, SaaS and integrations.",
    modules: [
      {
        week: 17,
        title: "Production RAG & Knowledge Assistants",
        project: "Company Knowledge Assistant",
      },
      {
        week: 18,
        title: "Multi-Agent Business Systems",
        project: "Business Operations Agent System",
      },
      {
        week: 19,
        title: "SaaS Architecture & Productisation",
        project: "AI SaaS MVP",
      },
      {
        week: 20,
        title: "Integrations, Reliability & Quality",
        project: "Integrated Business Automation Platform",
      },
    ],
  },
  {
    phase: 5,
    name: "Business & Career Accelerator",
    weeks: "Weeks 21–24",
    access: "Paid",
    focus:
      "Selling AI, client acquisition, freelancing, remote jobs and capstone.",
    modules: [
      {
        week: 21,
        title: "Learn to Sell AI Solutions",
        project: "Offer, proposal and pricing sheet",
      },
      {
        week: 22,
        title: "Prospecting, Outreach & Demonstrations",
        project: "Outreach campaign and demo video",
      },
      {
        week: 23,
        title: "Freelancing & Remote Job Readiness",
        project: "Portfolio, CV and case studies",
      },
      {
        week: 24,
        title: "Capstone, Demo Day & Graduation",
        project: "Capstone presentation and working project",
      },
    ],
  },
];

export const OUTCOMES = [
  "Explain AI concepts, model capabilities and limitations.",
  "Use model APIs and structured prompting.",
  "Build n8n automations with APIs and webhooks.",
  "Write Python services and connect them to LLMs.",
  "Build agents and RAG applications.",
  "Develop APIs with FastAPI and use PostgreSQL or Supabase.",
  "Build frontends with Next.js, React and TypeScript.",
  "Test, deploy, monitor and document applications.",
  "Package offers, run discovery calls, demo, price and close projects.",
  "Present a portfolio and pursue freelance, agency or remote opportunities.",
];

export const PORTFOLIO = [
  {
    name: "AI Lead Generation System",
    skills: "Lead research, n8n, APIs, qualification and follow-up.",
  },
  {
    name: "AI Customer Support Agent",
    skills: "Prompting, retrieval, escalation and support workflows.",
  },
  {
    name: "AI Sales Agent",
    skills: "Qualification, conversation design, CRM updates and appointments.",
  },
  {
    name: "AI SaaS Dashboard",
    skills: "Next.js, FastAPI, database, authentication and deployment.",
  },
  {
    name: "AI Voice Receptionist",
    skills: "Voice APIs, conversation flow, integrations and handoff.",
  },
  {
    name: "Company Knowledge Assistant",
    skills: "Ingestion, embeddings, vector search, RAG and citations.",
  },
  {
    name: "Agentic Operations System",
    skills: "Tool use, orchestration, approvals and monitoring.",
  },
  {
    name: "Business Automation Platform",
    skills: "End-to-end architecture, integrations and product thinking.",
  },
];

export const TRAINING_FAQ = [
  {
    q: "When does the class start?",
    a: `The free 5-week class starts on ${START_DATE}. Register before then and we will email you the schedule and joining details.`,
  },
  {
    q: "Is the 5-week class really free?",
    a: "Yes. Weeks 1–5 are 100% free. You may still choose to use third-party tools that carry their own costs, such as API credits or hosting. We point out low-cost alternatives and teach you how to monitor usage and set spending limits.",
  },
  {
    q: "Do I need coding experience?",
    a: "No. The class is beginner-friendly and starts from AI fundamentals. Developers are welcome too: assignments have separate beginner and developer paths where needed.",
  },
  {
    q: "How much time should I set aside?",
    a: "Plan for 4–6 hours a day across recorded lessons, live teaching, live coding, an independent assignment and a review session.",
  },
  {
    q: "What happens after Week 5?",
    a: "You present your project at the foundation showcase and receive an invitation to the paid professional programme (Weeks 6–24), which costs ₦150,000. Its scope and payment terms are shared transparently before you decide.",
  },
  {
    q: "Will this guarantee me a job or clients?",
    a: "No. We do not promise income, clients, jobs or remote employment. What you get is practical skill, working portfolio projects and a clear plan for freelancing, an agency or remote roles.",
  },
  {
    q: "How do I join?",
    a: REGISTRATION_OPEN
      ? "Register on the registration page with your email. You get a confirmation email straight away, and the schedule and joining details are sent to your inbox. You can also join the WhatsApp community for day-to-day chat and support."
      : "Registration for the current cohort has closed. If you have already registered, check your inbox for the class schedule and joining details. You can also join our WhatsApp community for updates and announcements on the next cohort.",
  },
];
