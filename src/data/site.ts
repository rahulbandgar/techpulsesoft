/** Company details and page content. Edit the site's text here. */

export const SITE = {
  name: "TechPulseSoft",
  email: "hello@techpulsesoft.com",
  hours: "Monday to Friday, 9:00 AM to 6:00 PM",
  linkedin: "https://www.linkedin.com/company/techpulsesoft",
  github: "https://github.com/techpulsesoft",
};

export const NAV = [
  { label: "About", href: "/#about" },
  { label: "Services", href: "/#services" },
  { label: "Technologies", href: "/#tech" },
  { label: "Industries", href: "/#industries" },
  { label: "Work", href: "/#projects" },
  { label: "FAQ", href: "/#faq" },
  { label: "Careers", href: "/careers/" },
  { label: "Contact", href: "/#contact" },
];

export const ABOUT_POINTS = [
  { title: "Enterprise Architecture", text: "Systems designed to scale with your business." },
  { title: "Secure by Design", text: "Security baked in from day one, not bolted on." },
  { title: "Agile Delivery", text: "Transparent, iterative, predictable shipping." },
  { title: "AI-Ready Solutions", text: "Future-proof platforms built for intelligence." },
];

export const SERVICES = [
  { icon: "blocks", title: "Custom Software Development", items: ["Enterprise-grade web applications", "Business automation", "Workflow systems", "Internal portals", "Legacy modernization"] },
  { icon: "rocket", title: "Product Engineering", items: ["MVP development", "Product architecture", "SaaS platforms", "API development", "Platform engineering"] },
  { icon: "chip", title: "AI Solutions", items: ["AI assistants", "Document intelligence", "Workflow automation", "Generative AI", "Machine learning integration"] },
  { icon: "chain", title: "Blockchain Development", items: ["Tokenization platforms", "Digital assets and smart contracts", "Wallet integration", "Enterprise blockchain", "Ethereum, Hyperledger, Solana"] },
  { icon: "cloud", title: "Cloud Solutions", items: ["AWS, Azure, Google Cloud", "Microservices", "Docker and Kubernetes", "DevOps", "CI/CD"] },
  { icon: "compass", title: "Enterprise Consulting", items: ["Digital transformation", "Architecture review", "Technology strategy", "Performance optimization", "Software modernization"] },
] as const;

export const REASONS = [
  "Enterprise Architecture Expertise",
  "Secure by Design",
  "Agile Delivery",
  "Cloud Native Development",
  "API First Design",
  "AI Ready Solutions",
  "Transparent Communication",
  "Long Term Partnership",
];

export const TECHNOLOGIES = [
  "Java", "Spring Boot", "Python", "Node.js", "React", "Angular", "AWS", "Azure", "Docker", "Kubernetes", "Kafka", "PostgreSQL",
  "Oracle", "MongoDB", "Redis", "Ethereum", "Solidity", "Hyperledger", "Solana", "OpenAI", "LangChain", "TensorFlow", "GitHub", "Jenkins",
];

export const INDUSTRIES = [
  "Financial Services", "FinTech", "Healthcare", "Retail", "Supply Chain", "Manufacturing", "Insurance", "Logistics", "Government", "Education", "Startups",
];

export const PROCESS = [
  { title: "Discovery", text: "Understand goals, constraints and success metrics." },
  { title: "Architecture", text: "Design scalable, secure system foundations." },
  { title: "UI / UX Design", text: "Craft intuitive, conversion-focused experiences." },
  { title: "Agile Development", text: "Ship in iterations with continuous feedback." },
  { title: "Testing", text: "Automated quality gates and security validation." },
  { title: "Deployment", text: "Zero-downtime releases via CI/CD pipelines." },
  { title: "Support & Maintenance", text: "Monitoring, optimization and long-term partnership." },
];

export const PROJECTS = [
  { tag: "FinTech", title: "Enterprise Banking Platform", text: "Secure, scalable core banking workflows and APIs." },
  { tag: "Blockchain", title: "Blockchain Tokenization Platform", text: "Digital asset issuance with smart-contract automation." },
  { tag: "AI", title: "AI Customer Support Assistant", text: "Generative AI assistant with document intelligence." },
  { tag: "Operations", title: "Inventory Management System", text: "Real-time stock visibility across the supply chain." },
  { tag: "Healthcare", title: "Healthcare Portal", text: "Compliant patient and provider engagement platform." },
  { tag: "FinTech", title: "Payment Processing Platform", text: "High-throughput, PCI-aware payments infrastructure." },
  { tag: "CRM", title: "CRM Solution", text: "360° customer data with automation workflows." },
  { tag: "Marketplace", title: "Digital Marketplace", text: "Multi-vendor commerce with secure settlements." },
];

export const FAQ = [
  { q: "What types of projects do you take on?", a: "From greenfield MVPs to enterprise modernization, across web platforms, AI products, blockchain solutions and cloud infrastructure." },
  { q: "How do engagements typically start?", a: "With a free consultation. We align on goals, scope and architecture before any code is written." },
  { q: "Which technologies do you specialize in?", a: "Java and Spring Boot, Node.js, React and Angular, Python, AWS, Azure and Google Cloud, Kubernetes, and blockchain stacks like Ethereum, Hyperledger and Solana." },
  { q: "Do you provide ongoing support?", a: "Yes. We offer monitoring, optimization and long-term maintenance as part of our partnership model." },
];
