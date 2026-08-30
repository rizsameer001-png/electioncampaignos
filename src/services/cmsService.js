// CMS Service for AI Election Campaign OS
// Manages Blogs (with Cloudinary uploads), Legal Policy Pages, FAQ Q&A, and Public Pages Configuration

export const INITIAL_CMS_BLOGS = [
  {
    id: 'blog-1',
    title: '5 Data-Driven Micro-Targeting Strategies for Assembly Elections 2026',
    slug: 'data-driven-micro-targeting-assembly-elections-2026',
    category: 'Election Strategy',
    tag: '#MicroTargeting',
    tags: ['MicroTargeting', 'Assembly2026', 'DataStrategy', 'SwingVoters'],
    date: 'Aug 2026',
    readTime: '5 min read',
    author: 'Chief Political Strategist',
    authorRole: 'Campaign Intelligence Director',
    imageUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    isCloudinary: false,
    isFeatured: true,
    isPublished: true,
    viewsCount: 1420,
    excerpt: 'Learn how segmenting swing polling booths and customizing volunteer canvassing scripts boosts turnout by up to 18%.',
    content: `In the modern electoral arena, generic broadcasting has been superseded by algorithmic micro-targeting. Political campaigns that harness booth-level voter sentiment analytics gain an overwhelming advantage in close assembly and parliamentary contests.

### 1. Granular Booth-Level Clustering
Instead of treating an entire constituency as a homogenous block, analyze individual polling booths (approx. 1,000–1,200 voters each). Group them into:
- **Base Loyalty Strongholds:** Requires turnout maximization & early morning voting drives.
- **Swing Decider Booths:** Requires hyper-localized policy solutions (e.g. drinking water, drainage, flyover demands).
- **Opposition Leaners:** Low resource expenditure; focus on dampening turnout or addressing anti-incumbency nuances.

### 2. Tailored Multilingual Campaign Messaging
With AI speech generators operating across 12 regional languages, candidate messages can be tailored specifically for youth demographics, farmers, women self-help groups, and small business traders.

### 3. Synchronized GPS Volunteer Canvassing
Equip ground cadres with mobile task checklists and real-time door-to-door survey logging. Track canvassing heatmaps live from the central war room to prevent coverage dead zones.

### 4. Dynamic Sentiment Tracking & Counter-Narratives
Monitor local social chatter and booth-level WhatsApp groups to preempt opposition propaganda before it takes root.`,
    seoTitle: 'Micro-Targeting Strategies for Assembly Elections | AI Campaign OS',
    seoDescription: 'Discover 5 data-driven micro-targeting strategies using booth analytics, AI speech generation, and volunteer field coordination.'
  },
  {
    id: 'blog-2',
    title: 'Booth Management Masterclass: How to Mobilize 80%+ Voter Turnout on Polling Day',
    slug: 'booth-management-masterclass-voter-turnout',
    category: 'Booth Management',
    tag: '#BoothVictory',
    tags: ['BoothManagement', 'TurnoutDrive', 'ECIRules', 'VoterSlip'],
    date: 'Jul 2026',
    readTime: '7 min read',
    author: 'National Field Operations Lead',
    authorRole: 'Election Operations Expert',
    imageUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1200&q=80',
    isCloudinary: false,
    isFeatured: false,
    isPublished: true,
    viewsCount: 980,
    excerpt: 'Actionable blueprints for appointing Booth Adhyakshas, Panna Pramukhs, and conducting 3-wave voter mobilization.',
    content: `Victory in an election is not won on the television screen; it is sealed at the 200-meter perimeter of the polling booth. A disciplined, technology-backed booth machinery converts voter goodwill into actual ballots inside the EVM.

### The 3-Wave Polling Day Protocol
1. **Wave 1 (07:00 AM – 10:30 AM): The Early Base Surge**
   Mobilize committed elderly voters, working professionals, and family networks before queues form. Aim for 30% booth turnout before 11 AM.
2. **Wave 2 (11:00 AM – 02:30 PM): The Working & Homemaker Window**
   Deploy volunteer rickshaws and assistance teams to bring homemakers, artisans, and shopkeepers to the booth.
3. **Wave 3 (03:00 PM – 05:30 PM): The Undecided & Late Rush**
   Cross-reference marked voter lists with war room database. Send Panna Pramukhs for second-pass knocks on doors of uncast votes.

### Digital Voter Slip Distribution
Distribute digital voter slips with booth location, serial number, and EPIC identification QR codes directly via WhatsApp to eliminate booth confusion.`,
    seoTitle: 'Booth Management Masterclass for Election Campaigns | AI Campaign OS',
    seoDescription: 'Comprehensive guide to appointing booth captains, executing 3-wave turnout protocols, and digital voter slip distribution.'
  },
  {
    id: 'blog-3',
    title: 'Model Code of Conduct (MCC) & Digital Compliance Guide for 2026 Campaigns',
    slug: 'mcc-digital-compliance-guide-2026',
    category: 'Legal Rules',
    tag: '#ECICompliance',
    tags: ['ECICompliance', 'LegalRules', 'MCC', 'SocialMediaMonitoring'],
    date: 'Jun 2026',
    readTime: '4 min read',
    author: 'Legal & Electoral Compliance Counsel',
    authorRole: 'Supreme Court & ECI Advocate',
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
    isCloudinary: false,
    isFeatured: false,
    isPublished: true,
    viewsCount: 1650,
    excerpt: 'Key ECI regulations regarding pre-certification of political advertisements, social media disclosure, and expenditure auditing.',
    content: `The Election Commission of India (ECI) has substantially upgraded digital oversight mechanisms for social media advertising, bulk SMS, AI-generated synthetic media, and candidate spending accounting.

### Critical Compliance Pillars
- **MCMC Pre-Certification:** All video advertisements, radio jingles, and sponsored digital banners must receive certification from the Media Certification and Monitoring Committee before release.
- **Candidate Expenditure Ledger:** Maintain daily digital accounting of ground vehicles, sound systems, rally chairs, volunteer tea allowances, and digital ad boosts.
- **Deepfake & AI Disclosure:** Strict prohibition against non-consensual synthetic impersonations of political figures. Ensure all AI-generated campaign infographics carry authorized disclaimers.
- **Silence Period (Last 48 Hours):** Total embargo on digital campaign broadcasts, press conferences, and automated messaging once campaigning halts.`,
    seoTitle: 'ECI Model Code of Conduct & Digital Advertising Compliance 2026',
    seoDescription: 'Stay compliant with ECI rules on MCMC certification, AI disclaimers, and candidate expenditure logs.'
  },
  {
    id: 'blog-4',
    title: 'Building an AI War Room: How High-Performing Campaigns Leverage Real-Time Telemetry',
    slug: 'building-an-ai-war-room-real-time-telemetry',
    category: 'Digital Campaigning',
    tag: '#AIWarRoom',
    tags: ['AIWarRoom', 'Telemetry', 'LiveCommand', 'BigDataElections'],
    date: 'May 2026',
    readTime: '6 min read',
    author: 'Director of AI Engineering',
    authorRole: 'Campaign OS Core Architect',
    imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    isCloudinary: false,
    isFeatured: true,
    isPublished: true,
    viewsCount: 2100,
    excerpt: 'Architecting an integrated war room dashboard that unifies rally attendance, voter sentiment, and financial burn rate.',
    content: `A modern political war room is no longer a smoky backroom with paper maps and chalkboards. It is an algorithmic command center providing the candidate with real-time operational clarity across hundreds of polling booths simultaneously.

### Core Modules of an Election War Room
1. **Live GPS Field Telemetry:** Monitor volunteer positions, active door visits, and survey completion velocity.
2. **Dynamic Speech Synthesizer:** Instantly generate speeches addressing local ward issues 20 minutes before the candidate steps onto the rally stage.
3. **Sentiment & Social Radar:** Track neighborhood-level sentiment spikes, opposition counter-rallies, and emerging electoral concerns.
4. **Fundraising & Budget Burn Rate Tracker:** Ensure candidate expenditures remain strictly within legal ceilings while maximizing digital and ground return on investment.`,
    seoTitle: 'Building an AI Election War Room | Technology & Real-Time Telemetry',
    seoDescription: 'How leading campaigns architect centralized AI war rooms with GPS field tracking, speech synthesis, and sentiment analytics.'
  }
];

export const INITIAL_CMS_POLICIES = [
  {
    id: 'privacy',
    slug: 'privacy-policy',
    title: 'Voter & Campaign Data Privacy Policy',
    subtitle: 'Comprehensive Data Protection & Candidate Data Sovereignty Charter',
    badge: 'DPDP Act 2023 & ISO 27001 Certified',
    lastUpdated: 'August 2026',
    isActive: true,
    sections: [
      {
        id: 'sec-1',
        heading: '1. Commitment to Voter Data Sovereignty & Confidentiality',
        body: 'AI Election Campaign OS is committed to maintaining the highest security, confidentiality, and data sovereignty standards in democratic technology. We strictly adhere to the Digital Personal Data Protection (DPDP) Act 2023, Election Commission of India (ECI) Model Code of Conduct directives, and ISO 27001 information security standards.'
      },
      {
        id: 'sec-2',
        heading: '2. Encryption at Rest & in Transit',
        body: 'All candidate voter lists, booth survey aggregates, volunteer contact directories, and telemetry metrics are isolated per constituency partition and protected with military-grade AES-256 encryption at rest and TLS 1.3 in transit. Voter telephone numbers and personal identifiers collected during canvassing are strictly sequestered from public visibility.'
      },
      {
        id: 'sec-3',
        heading: '3. Zero Third-Party Monetization Guarantee',
        body: 'Under no circumstances do we sell, rent, commercialize, or cross-share campaign intelligence or voter contact information with third-party advertisers, commercial brokerages, or rival political organizations. Each campaign owns exclusive rights to their generated data.'
      },
      {
        id: 'sec-4',
        heading: '4. Data Retention & Right to Erasure',
        body: 'Candidates may request complete cryptographic purging of all voter canvassing data and volunteer logs upon the conclusion of the election cycle by submitting a verified authorization request to the Data Privacy Officer.'
      }
    ],
    officerInfo: {
      dpoName: 'Chief Privacy & Compliance Officer',
      email: 'privacy@aielection.in',
      phone: '+91 (800) 246-8800',
      address: '12th Floor, Express Towers, Nariman Point, Mumbai - 400021, India'
    }
  },
  {
    id: 'cookies',
    slug: 'cookies-policy',
    title: 'Cookie & Session Governance Policy',
    subtitle: 'Operational Security, MFA Tokens & Session Integrity',
    badge: 'Essential Security Only',
    lastUpdated: 'August 2026',
    isActive: true,
    sections: [
      {
        id: 'sec-1',
        heading: '1. Strictly Essential Authentication Cookies',
        body: 'The platform utilizes essential session tokens solely for validating candidate logins, multi-factor authentication (MFA), role-based session states (Super Admin, Campaign Admin, Candidate, Volunteer), and cross-site request forgery (CSRF) defense.'
      },
      {
        id: 'sec-2',
        heading: '2. No Third-Party Behavioral Tracking',
        body: 'Our platform does not employ behavioral tracking cookies or third-party retargeting pixels across public or candidate dashboards. All telemetry is aggregated strictly to optimize war room response speeds and prevent brute-force intrusion attempts.'
      },
      {
        id: 'sec-3',
        heading: '3. Browser Management & Preference Controls',
        body: 'Users can disable non-essential client storage via browser preferences. Essential authentication tokens required for secure candidate sign-in cannot be bypassed without terminating the active command center session.'
      }
    ]
  },
  {
    id: 'terms',
    slug: 'terms-and-conditions',
    title: 'Platform Terms & Conditions of Service',
    subtitle: 'Candidate Service Level Agreement, Acceptable Use & Electoral Integrity',
    badge: 'Legally Binding Agreement',
    lastUpdated: 'August 2026',
    isActive: true,
    sections: [
      {
        id: 'sec-1',
        heading: '1. Authorized Electoral Representation',
        body: 'Candidate accounts are provisioned exclusively for officially nominated candidates, registered political party committees, or authorized independent campaign managers. Each campaign organization maintains sole legal ownership over their campaign assertions and public manifestos.'
      },
      {
        id: 'sec-2',
        heading: '2. Acceptable Use & AI Generation Ethics',
        body: 'Subscribers agree not to utilize the AI speech generation or messaging engines to produce hate speech, communal defamation, unverified synthetic disinformation, or content violating Section 123 of the Representation of the People Act 1951.'
      },
      {
        id: 'sec-3',
        heading: '3. Platform Uptime & Emergency Support SLAs',
        body: 'We commit to 99.9% uptime during active election cycles with dedicated 24/7 technical war room support for Lok Sabha, Vidhan Sabha, and Municipal corporation election phases.'
      },
      {
        id: 'sec-4',
        heading: '4. Termination & Account Suspension',
        body: 'Super Administrators reserve the right to suspend accounts immediately upon evidence of unauthorized credentials sharing, malicious data scraping, or verified regulatory sanctions issued by the Election Commission of India.'
      }
    ]
  },
  {
    id: 'disclaimer',
    slug: 'disclaimer-eci-compliance',
    title: 'Legal Disclaimer & ECI Model Code Notice',
    subtitle: 'Independent Election Intelligence Technology Provider Notice',
    badge: 'Statutory Notice',
    lastUpdated: 'August 2026',
    isActive: true,
    sections: [
      {
        id: 'sec-1',
        heading: '1. Independent Technology Solution',
        body: 'AI Election Campaign OS is an independent electoral intelligence software solution and is not an official branch or subsidiary of the Election Commission of India (ECI) or any governmental authority. All election analysis is derived from public demographic figures and candidate-conducted field surveys.'
      },
      {
        id: 'sec-2',
        heading: '2. Candidate Legal Responsibility for Field Materials',
        body: 'Candidates remain solely responsible for ensuring that all speeches, banners, and digital advertisements generated through the platform comply with local election returning officer directives, expenditure ceilings, and silence-period rules.'
      }
    ]
  }
];

export const INITIAL_CMS_FAQS = [
  {
    id: 'faq-1',
    category: 'General Overview',
    audience: 'Public & Candidates',
    orderIndex: 1,
    isActive: true,
    question: 'What is AI Election Campaign OS and how does it help win elections?',
    answer: 'AI Election Campaign OS is an end-to-end election intelligence and command platform. It unites booth-level voter sentiment analytics, GPS volunteer tracking, regional speech generation in 12 languages, AI manifesto creation, and candidate compliance management into a centralized, real-time war room.'
  },
  {
    id: 'faq-2',
    category: 'Candidate Onboarding',
    audience: 'Candidates',
    orderIndex: 2,
    isActive: true,
    question: 'How quickly can our campaign team be onboarded before election day?',
    answer: 'Our rapid onboarding protocol activates candidate war rooms within 2 to 4 hours. Once your constituency boundary and booth voter lists are configured, AI models immediately generate localized demographic insights and volunteer canvassing routes.'
  },
  {
    id: 'faq-3',
    category: 'Data Privacy & Security',
    audience: 'All',
    orderIndex: 3,
    isActive: true,
    question: 'How secure is our voter data and internal campaign strategy?',
    answer: 'All campaign voter records, survey notes, and speech archives are encrypted with AES-256 at rest and TLS 1.3 in transit. Data is stored in private, isolated database partitions with strict Role-Based Access Controls (RBAC) adhering to the DPDP Act 2023.'
  },
  {
    id: 'faq-4',
    category: 'Booth & War Room',
    audience: 'Campaign Managers',
    orderIndex: 4,
    isActive: true,
    question: 'Can ground volunteers use the mobile portal without internet in remote rural booths?',
    answer: 'Yes! The mobile volunteer canvassing tool supports offline voter survey capture and local caching. As soon as the volunteer connects to cellular signal or Wi-Fi, all survey responses automatically synchronize with the central war room telemetry.'
  },
  {
    id: 'faq-5',
    category: 'Pricing & Billing',
    audience: 'Candidates & Parties',
    orderIndex: 5,
    isActive: true,
    question: 'What packages are available for Vidhan Sabha and Lok Sabha elections?',
    answer: 'We provide specialized packages tailored to the scale of your constituency: Assembly Starter (single Vidhan Sabha seat), Parliamentary War Room (full Lok Sabha segment with 7-9 assembly booths), and State Party Enterprise with multi-candidate command centers.'
  },
  {
    id: 'faq-6',
    category: 'ECI Compliance',
    audience: 'All',
    orderIndex: 6,
    isActive: true,
    question: 'Does the system assist with ECI candidate expenditure accounting?',
    answer: 'Yes! The built-in Financial Tracker logs rally expenditures, printing costs, vehicle fuel, and digital advertising, producing ready-to-file audit reports formatted according to ECI expenditure register standards.'
  }
];

export const INITIAL_PUBLIC_PAGES_CONFIG = [
  {
    id: 'page-home',
    key: 'home',
    name: 'Home / Hero Landing',
    path: '/',
    status: 'active',
    metaTitle: 'AI Election Campaign OS | Next-Gen Political Intelligence War Room',
    metaDescription: 'Win elections with booth-level data analytics, real-time AI micro-targeting, and volunteer field coordination.',
    category: 'Core',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-readiness',
    key: 'readiness',
    name: 'Electoral Readiness Calculator',
    path: '/#readiness',
    status: 'active',
    metaTitle: 'Campaign Readiness Score Calculator | AI Campaign OS',
    metaDescription: 'Assess your election campaign readiness across voter outreach, booth strength, and digital presence in 2 minutes.',
    category: 'Interactive Tools',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-planner',
    key: 'planner',
    name: 'AI 4-Week Campaign Planner',
    path: '/#planner',
    status: 'active',
    metaTitle: 'AI 4-Week Election Roadmap & Strategy Generator',
    metaDescription: 'Generate an automated 4-week rally, outreach, and digital advertising schedule customized to your constituency.',
    category: 'Interactive Tools',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-services',
    key: 'services',
    name: 'Services & War Room Solutions',
    path: '/#services',
    status: 'active',
    metaTitle: 'Political Campaign Services & War Room Deployment',
    metaDescription: 'Explore our AI speech generator, booth mapping, ground volunteer tracking, and opposition research suites.',
    category: 'Marketing',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-cases',
    key: 'case-studies',
    name: 'Case Studies & Victory Track Record',
    path: '/#case-studies',
    status: 'active',
    metaTitle: 'Proven Election Victories & Case Studies 2024-2026',
    metaDescription: 'Read how political candidates achieved decisive victories with our booth intelligence systems.',
    category: 'Marketing',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-pricing',
    key: 'pricing',
    name: 'Campaign Pricing & Tiers',
    path: '/#pricing',
    status: 'active',
    metaTitle: 'Transparent Campaign Packages | Vidhan Sabha & Lok Sabha',
    metaDescription: 'Compare candidate tiers, pricing, and campaign ROI calculators.',
    category: 'Marketing',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-blog',
    key: 'blog',
    name: 'Blogs & Political Intelligence Hub',
    path: '/#blog',
    status: 'active',
    metaTitle: 'Election Strategy Blog & Micro-Targeting Insights',
    metaDescription: 'Expert electoral strategy, booth management masterclasses, and ECI compliance updates.',
    category: 'CMS',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-citizen',
    key: 'citizen',
    name: 'Citizen Portal & Booth Finder',
    path: '/#citizen',
    status: 'active',
    metaTitle: 'Citizen Services & Voter Booth Locator',
    metaDescription: 'Locate polling booths and report local constituency civic grievances.',
    category: 'Public Services',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-policies',
    key: 'policies',
    name: 'Legal Policy & Compliance Center',
    path: '/#policies',
    status: 'active',
    metaTitle: 'Privacy Policy, Cookies & Terms | AI Campaign OS',
    metaDescription: 'DPDP 2023 compliant privacy charter, security standards, and candidate service agreements.',
    category: 'Legal',
    lastModified: new Date().toISOString()
  },
  {
    id: 'page-faq',
    key: 'faq',
    name: 'FAQ & Knowledge Base',
    path: '/#faq',
    status: 'active',
    metaTitle: 'Frequently Asked Questions | AI Election Campaign OS',
    metaDescription: 'Clear answers on candidate onboarding, war room setup, and voter data protection.',
    category: 'Support',
    lastModified: new Date().toISOString()
  }
];

// Local Storage Keys
const BLOGS_STORAGE_KEY = 'campaign_os_cms_blogs';
const POLICIES_STORAGE_KEY = 'campaign_os_cms_policies';
const FAQS_STORAGE_KEY = 'campaign_os_cms_faqs';
const PAGES_CONFIG_STORAGE_KEY = 'campaign_os_cms_pages_config';

// ----------------------------------------------------------------------------
// BLOGS CRUD HELPERS
// ----------------------------------------------------------------------------
export function getStoredBlogs() {
  try {
    const saved = localStorage.getItem(BLOGS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored blogs:', e);
  }
  return INITIAL_CMS_BLOGS;
}

export function saveStoredBlogs(blogs) {
  try {
    localStorage.setItem(BLOGS_STORAGE_KEY, JSON.stringify(blogs));
    window.dispatchEvent(new CustomEvent('campaign_os_blogs_updated', { detail: blogs }));
  } catch (e) {
    console.error('Error saving blogs:', e);
  }
}

export async function fetchBlogsApi() {
  try {
    const res = await fetch('/api/cms/blogs');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        saveStoredBlogs(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch blogs from API, using cached data:', e);
  }
  return getStoredBlogs();
}

export async function createOrUpdateBlogApi(blog) {
  const current = getStoredBlogs();
  let updatedList;
  const isEditing = current.some(b => b.id === blog.id);

  if (isEditing) {
    updatedList = current.map(b => b.id === blog.id ? { ...b, ...blog, updatedAt: new Date().toISOString() } : b);
  } else {
    const newBlog = {
      ...blog,
      id: blog.id || `blog-${Date.now()}`,
      viewsCount: blog.viewsCount || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    updatedList = [newBlog, ...current];
  }

  saveStoredBlogs(updatedList);

  // Sync with Backend
  try {
    await fetch('/api/cms/blogs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(blog)
    });
  } catch (e) {
    console.warn('Could not sync blog to backend:', e);
  }

  return updatedList;
}

export async function deleteBlogApi(blogId) {
  const current = getStoredBlogs();
  const filtered = current.filter(b => b.id !== blogId);
  saveStoredBlogs(filtered);

  try {
    await fetch(`/api/cms/blogs/${blogId}`, { method: 'DELETE' });
  } catch (e) {
    console.warn('Could not delete blog on backend:', e);
  }
  return filtered;
}

// ----------------------------------------------------------------------------
// POLICIES CRUD HELPERS
// ----------------------------------------------------------------------------
export function getStoredPolicies() {
  try {
    const saved = localStorage.getItem(POLICIES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored policies:', e);
  }
  return INITIAL_CMS_POLICIES;
}

export function saveStoredPolicies(policies) {
  try {
    localStorage.setItem(POLICIES_STORAGE_KEY, JSON.stringify(policies));
    window.dispatchEvent(new CustomEvent('campaign_os_policies_updated', { detail: policies }));
  } catch (e) {
    console.error('Error saving policies:', e);
  }
}

export async function fetchPoliciesApi() {
  try {
    const res = await fetch('/api/cms/policies');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        saveStoredPolicies(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch policies from API, using cached data:', e);
  }
  return getStoredPolicies();
}

export async function savePolicyApi(policy) {
  const current = getStoredPolicies();
  const updated = current.map(p => p.id === policy.id ? { ...p, ...policy, updatedAt: new Date().toISOString() } : p);
  saveStoredPolicies(updated);

  try {
    await fetch('/api/cms/policies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(policy)
    });
  } catch (e) {
    console.warn('Could not sync policy to backend:', e);
  }
  return updated;
}

// ----------------------------------------------------------------------------
// FAQS (QUESTION & ANSWERS) CRUD HELPERS
// ----------------------------------------------------------------------------
export function getStoredFaqs() {
  try {
    const saved = localStorage.getItem(FAQS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored FAQs:', e);
  }
  return INITIAL_CMS_FAQS;
}

export function saveStoredFaqs(faqs) {
  try {
    localStorage.setItem(FAQS_STORAGE_KEY, JSON.stringify(faqs));
    window.dispatchEvent(new CustomEvent('campaign_os_faqs_updated', { detail: faqs }));
  } catch (e) {
    console.error('Error saving FAQs:', e);
  }
}

export async function fetchFaqsApi() {
  try {
    const res = await fetch('/api/cms/faqs');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        saveStoredFaqs(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch FAQs from API, using cached data:', e);
  }
  return getStoredFaqs();
}

export async function createOrUpdateFaqApi(faq) {
  const current = getStoredFaqs();
  let updatedList;
  const isEditing = current.some(f => f.id === faq.id);

  if (isEditing) {
    updatedList = current.map(f => f.id === faq.id ? { ...f, ...faq, updatedAt: new Date().toISOString() } : f);
  } else {
    const newFaq = {
      ...faq,
      id: faq.id || `faq-${Date.now()}`,
      orderIndex: faq.orderIndex || current.length + 1,
      isActive: faq.isActive !== undefined ? faq.isActive : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    updatedList = [...current, newFaq];
  }

  saveStoredFaqs(updatedList);

  try {
    await fetch('/api/cms/faqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(faq)
    });
  } catch (e) {
    console.warn('Could not sync FAQ to backend:', e);
  }
  return updatedList;
}

export async function deleteFaqApi(faqId) {
  const current = getStoredFaqs();
  const filtered = current.filter(f => f.id !== faqId);
  saveStoredFaqs(filtered);

  try {
    await fetch(`/api/cms/faqs/${faqId}`, { method: 'DELETE' });
  } catch (e) {
    console.warn('Could not delete FAQ on backend:', e);
  }
  return filtered;
}

// ----------------------------------------------------------------------------
// PUBLIC PAGES CONFIG HELPERS
// ----------------------------------------------------------------------------
export function getStoredPagesConfig() {
  try {
    const saved = localStorage.getItem(PAGES_CONFIG_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored public pages config:', e);
  }
  return INITIAL_PUBLIC_PAGES_CONFIG;
}

export function saveStoredPagesConfig(pages) {
  try {
    localStorage.setItem(PAGES_CONFIG_STORAGE_KEY, JSON.stringify(pages));
    window.dispatchEvent(new CustomEvent('campaign_os_pages_config_updated', { detail: pages }));
  } catch (e) {
    console.error('Error saving public pages config:', e);
  }
}
