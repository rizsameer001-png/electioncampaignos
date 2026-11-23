// CMS Service for AI Election Campaign OS
// Manages Blogs (with Cloudinary uploads), Legal Policy Pages, FAQ Q&A, and Public Pages Configuration

function safeSetLocalStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    if (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014 || (e.message && e.message.toLowerCase().includes('quota'))) {
      console.warn(`[CMS Storage] QuotaExceededError for key "${key}". Skipping cache write.`);
    } else {
      console.warn(`[CMS Storage] Error writing to localStorage for key "${key}":`, e);
    }
  }
}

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
    id: 'page-about',
    key: 'about',
    name: 'About Us / Campaign OS Platform',
    path: '/about',
    status: 'active',
    metaTitle: 'About Us | AI Election Campaign OS',
    metaDescription: 'Empowering democratic leadership with next-generation electoral intelligence, data science, and campaign war rooms.',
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
    safeSetLocalStorage(BLOGS_STORAGE_KEY, blogs);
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

export async function fetchPublicBlogsApi() {
  try {
    const res = await fetch('/api/public/blogs');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch public blogs from API:', e);
  }
  return getStoredBlogs().filter(b => b.isPublished !== false);
}

export async function fetchPublicBlogBySlugApi(slug) {
  try {
    const res = await fetch(`/api/public/blogs/${encodeURIComponent(slug)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch blog by slug from API:', e);
  }
  const found = getStoredBlogs().find(b => b.slug === slug && b.isPublished !== false);
  return found || null;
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
    safeSetLocalStorage(POLICIES_STORAGE_KEY, policies);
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
  return createOrUpdatePolicyApi(policy);
}

export async function createOrUpdatePolicyApi(policy) {
  const current = getStoredPolicies();
  let updatedList;
  const isEditing = current.some(p => p.id === policy.id);
  const slug = policy.slug || policy.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  if (isEditing) {
    updatedList = current.map(p => p.id === policy.id ? { ...p, ...policy, slug, updatedAt: new Date().toISOString() } : p);
  } else {
    const newPolicy = {
      ...policy,
      id: policy.id || `policy-${Date.now()}`,
      slug,
      lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      isActive: policy.isActive !== undefined ? policy.isActive : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    updatedList = [...current, newPolicy];
  }
  saveStoredPolicies(updatedList);

  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    await fetch('/api/cms/policies', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(policy)
    });
  } catch (e) {
    console.warn('Could not sync policy to backend:', e);
  }
  return updatedList;
}

export async function deletePolicyApi(policyId) {
  const current = getStoredPolicies();
  const filtered = current.filter(p => p.id !== policyId);
  saveStoredPolicies(filtered);

  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    await fetch(`/api/cms/policies/${policyId}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
  } catch (e) {
    console.warn('Could not delete policy on backend:', e);
  }
  return filtered;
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
    safeSetLocalStorage(FAQS_STORAGE_KEY, faqs);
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
    safeSetLocalStorage(PAGES_CONFIG_STORAGE_KEY, pages);
    window.dispatchEvent(new CustomEvent('campaign_os_pages_config_updated', { detail: pages }));
  } catch (e) {
    console.error('Error saving public pages config:', e);
  }
}

// ----------------------------------------------------------------------------
// ADVISERS CONSTANTS & API HELPERS
// ----------------------------------------------------------------------------
export const ADVISERS_STORAGE_KEY = 'campaign_os_cms_advisers_v1';

export const INITIAL_CMS_ADVISERS = [
  {
    id: 'adv-1',
    name: 'Dr. Arvind Shrivastava',
    designation: 'Former ECI Advisory Panel Member',
    expertise: 'Electoral Reform & Demographics',
    bio: 'Over 25 years advising parliamentary and state assembly campaigns on booth-level micro-segmentation and voter turnout optimization.',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    displayOrder: 1,
    status: 'active'
  },
  {
    id: 'adv-2',
    name: 'Prof. Sunita Deshmukh',
    designation: 'Director, Electoral Analytics Institute',
    expertise: 'Voter Sentiment & Data Science',
    bio: 'Specialist in predictive swing voter modeling, caste coalition dynamics, and real-time polling telemetry across Northern India.',
    photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    displayOrder: 2,
    status: 'active'
  },
  {
    id: 'adv-3',
    name: 'Rajeshwar Verma',
    designation: 'Senior Advocate, Supreme Court',
    expertise: 'ECI Model Code & Campaign Legal Counsel',
    bio: 'Expert in Election Commission compliance, MCMC advertising clearance, campaign finance auditing, and statutory candidate disclosures.',
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    displayOrder: 3,
    status: 'active'
  }
];

export function getStoredAdvisers() {
  try {
    const saved = localStorage.getItem(ADVISERS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored advisers:', e);
  }
  return INITIAL_CMS_ADVISERS;
}

export function saveStoredAdvisers(advisers) {
  try {
    safeSetLocalStorage(ADVISERS_STORAGE_KEY, advisers);
    window.dispatchEvent(new CustomEvent('campaign_os_advisers_updated', { detail: advisers }));
  } catch (e) {
    console.error('Error saving advisers:', e);
  }
}

export async function fetchAdvisersApi(params = {}) {
  try {
    const queryStr = params.status ? `?status=${params.status}` : '';
    const res = await fetch(`/api/cms/advisers${queryStr}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        saveStoredAdvisers(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch advisers from API:', e);
  }
  return getStoredAdvisers();
}

export async function createOrUpdateAdviserApi(adviser) {
  const current = getStoredAdvisers();
  const isEditing = current.some(a => a.id === adviser.id);
  const id = adviser.id || `adv-${Date.now()}`;
  const updatedObj = { ...adviser, id, displayOrder: parseInt(adviser.displayOrder || 1, 10), status: adviser.status || 'active' };

  let updatedList;
  if (isEditing) {
    updatedList = current.map(a => a.id === id ? { ...a, ...updatedObj, updatedAt: new Date().toISOString() } : a);
  } else {
    updatedList = [...current, { ...updatedObj, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  }

  saveStoredAdvisers(updatedList);

  try {
    await fetch('/api/cms/advisers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedObj)
    });
  } catch (e) {
    console.warn('Could not sync adviser to API:', e);
  }
  return updatedList;
}

export async function deleteAdviserApi(id) {
  const current = getStoredAdvisers();
  const filtered = current.filter(a => a.id !== id);
  saveStoredAdvisers(filtered);

  try {
    await fetch(`/api/cms/advisers/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.warn('Could not delete adviser on API:', e);
  }
  return filtered;
}

// ----------------------------------------------------------------------------
// MEDIA PARTNERS CONSTANTS & API HELPERS
// ----------------------------------------------------------------------------
export const MEDIA_PARTNERS_STORAGE_KEY = 'campaign_os_cms_media_partners_v1';

export const INITIAL_CMS_MEDIA_PARTNERS = [
  {
    id: 'partner-1',
    partnerName: 'National Electoral Chronicle',
    logoUrl: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=300&q=80',
    websiteUrl: 'https://example.com/electoral-chronicle',
    description: 'Leading political news journal covering data-driven election campaigns and technology innovations.',
    displayOrder: 1,
    status: 'active'
  },
  {
    id: 'partner-2',
    partnerName: 'Democracy Wire India',
    logoUrl: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=300&q=80',
    websiteUrl: 'https://example.com/democracy-wire',
    description: 'Independent media network providing constituency telemetry analysis and booth victory case studies.',
    displayOrder: 2,
    status: 'active'
  },
  {
    id: 'partner-3',
    partnerName: 'Political Tech Today',
    logoUrl: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=300&q=80',
    websiteUrl: 'https://example.com/political-tech',
    description: 'Premier platform featuring AI-driven political intelligence and grassroots campaign management.',
    displayOrder: 3,
    status: 'active'
  }
];

export function getStoredMediaPartners() {
  try {
    const saved = localStorage.getItem(MEDIA_PARTNERS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored media partners:', e);
  }
  return INITIAL_CMS_MEDIA_PARTNERS;
}

export function saveStoredMediaPartners(partners) {
  try {
    safeSetLocalStorage(MEDIA_PARTNERS_STORAGE_KEY, partners);
    window.dispatchEvent(new CustomEvent('campaign_os_media_partners_updated', { detail: partners }));
  } catch (e) {
    console.error('Error saving media partners:', e);
  }
}

export async function fetchPublicMediaPartnersApi() {
  try {
    const res = await fetch('/api/public/media-partners');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch public media partners from API:', e);
  }
  return getStoredMediaPartners().filter(m => m.status === 'active');
}

export async function fetchMediaPartnersApi(params = {}) {
  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const queryStr = params.status ? `?status=${params.status}` : '';
    const res = await fetch(`/api/admin/media-partners${queryStr}`, {
      headers: {
        ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        saveStoredMediaPartners(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch media partners from API:', e);
  }
  return getStoredMediaPartners();
}

export async function createOrUpdateMediaPartnerApi(partner) {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  const current = getStoredMediaPartners();
  const isEditing = current.some(p => p.id === partner.id);
  const id = partner.id || `partner-${Date.now()}`;
  const updatedObj = { ...partner, id, displayOrder: parseInt(partner.displayOrder || 1, 10), status: partner.status || 'active' };

  let updatedList;
  if (isEditing) {
    updatedList = current.map(p => p.id === id ? { ...p, ...updatedObj, updatedAt: new Date().toISOString() } : p);
  } else {
    updatedList = [...current, { ...updatedObj, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  }

  saveStoredMediaPartners(updatedList);

  try {
    const res = await fetch('/api/admin/media-partners', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
      },
      body: JSON.stringify(updatedObj)
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const refreshedList = current.some(p => p.id === json.data.id)
          ? current.map(p => p.id === json.data.id ? { ...p, ...json.data } : p)
          : [...current, json.data];
        saveStoredMediaPartners(refreshedList);
        return refreshedList;
      }
    }
  } catch (e) {
    console.warn('Could not sync media partner to API:', e);
  }
  return updatedList;
}

export async function deleteMediaPartnerApi(id) {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  const current = getStoredMediaPartners();
  const filtered = current.filter(p => p.id !== id);
  saveStoredMediaPartners(filtered);

  try {
    await fetch(`/api/admin/media-partners/${id}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
      }
    });
  } catch (e) {
    console.warn('Could not delete media partner on API:', e);
  }
  return filtered;
}

// ============================================================================
// MEDIA LOGO CMS APIS (OPERATES EXCLUSIVELY ON media_logos TABLE)
// ============================================================================

export async function fetchPublicMediaLogosApi() {
  try {
    const res = await fetch('/api/public/media-logos');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch public media logos from API:', e);
  }
  return [];
}

export async function fetchMediaLogosApi(params = {}) {
  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const queryStr = params.status ? `?status=${params.status}` : '';
    const res = await fetch(`/api/admin/media-logos${queryStr}`, {
      headers: {
        ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch media logos from API:', e);
  }
  return [];
}

export async function createOrUpdateMediaLogoApi(logo) {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  const id = logo.id || `logo-${Date.now()}`;
  const updatedObj = { ...logo, id, displayOrder: parseInt(logo.displayOrder || 1, 10), status: logo.status || 'active' };

  try {
    const method = logo.id ? 'PUT' : 'POST';
    const url = logo.id ? `/api/admin/media-logos/${logo.id}` : '/api/admin/media-logos';
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
      },
      body: JSON.stringify(updatedObj)
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (e) {
    console.warn('Could not sync media logo to API:', e);
  }
  return updatedObj;
}

export async function deleteMediaLogoApi(id) {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  try {
    const res = await fetch(`/api/admin/media-logos/${id}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const json = await res.json();
      return json;
    }
  } catch (e) {
    console.warn('Could not delete media logo on API:', e);
  }
  return { success: false };
}



// ----------------------------------------------------------------------------
// TESTIMONIALS CONSTANTS & API HELPERS
// ----------------------------------------------------------------------------
export const TESTIMONIALS_STORAGE_KEY = 'campaign_os_cms_testimonials_v1';

export const INITIAL_CMS_TESTIMONIALS = [
  {
    id: 'testim-1',
    clientName: 'Vikramaditya Singh',
    designation: 'Sitting MLA & Assembly Candidate',
    organization: 'Progressive Democratic Alliance',
    testimonial: 'AI Election Campaign OS transformed our booth management. We tracked 380+ booths live and flipped 38 swing booths in the final week of canvassing.',
    campaign: 'Varanasi South Assembly 2026',
    photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    displayOrder: 1,
    status: 'active'
  },
  {
    id: 'testim-2',
    clientName: 'Archana Patil',
    designation: 'Municipal Councillor',
    organization: 'Jan Vikas Front',
    testimonial: 'The AI rally speech generator and citizen grievance tracker gave our campaign an unbeatable edge over incumbent candidates in our ward.',
    campaign: 'Gorakhpur Urban Municipal Ward 14',
    photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    displayOrder: 2,
    status: 'active'
  },
  {
    id: 'testim-3',
    clientName: 'Col. R. K. Sharma (Retd.)',
    designation: 'Campaign Operations Director',
    organization: 'National People Coalition',
    testimonial: 'The real-time GPS volunteer tracking and booth readiness calculator were instrumental in coordinating 1,400+ field workers seamlessly.',
    campaign: 'Amethi Parliamentary Constituency',
    photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80',
    displayOrder: 3,
    status: 'active'
  }
];

export function getStoredTestimonials() {
  try {
    const saved = localStorage.getItem(TESTIMONIALS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored testimonials:', e);
  }
  return INITIAL_CMS_TESTIMONIALS;
}

export function saveStoredTestimonials(testimonials) {
  try {
    safeSetLocalStorage(TESTIMONIALS_STORAGE_KEY, testimonials);
    window.dispatchEvent(new CustomEvent('campaign_os_testimonials_updated', { detail: testimonials }));
  } catch (e) {
    console.error('Error saving testimonials:', e);
  }
}

export async function fetchTestimonialsApi(params = {}) {
  try {
    const queryStr = params.status ? `?status=${params.status}` : '';
    const res = await fetch(`/api/cms/testimonials${queryStr}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        saveStoredTestimonials(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch testimonials from API:', e);
  }
  return getStoredTestimonials();
}

export async function createOrUpdateTestimonialApi(testimonial) {
  const current = getStoredTestimonials();
  const isEditing = current.some(t => t.id === testimonial.id);
  const id = testimonial.id || `testim-${Date.now()}`;
  const updatedObj = { ...testimonial, id, displayOrder: parseInt(testimonial.displayOrder || 1, 10), status: testimonial.status || 'active' };

  let updatedList;
  if (isEditing) {
    updatedList = current.map(t => t.id === id ? { ...t, ...updatedObj, updatedAt: new Date().toISOString() } : t);
  } else {
    updatedList = [...current, { ...updatedObj, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  }

  saveStoredTestimonials(updatedList);

  try {
    await fetch('/api/cms/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedObj)
    });
  } catch (e) {
    console.warn('Could not sync testimonial to API:', e);
  }
  return updatedList;
}

export async function deleteTestimonialApi(id) {
  const current = getStoredTestimonials();
  const filtered = current.filter(t => t.id !== id);
  saveStoredTestimonials(filtered);

  try {
    await fetch(`/api/cms/testimonials/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.warn('Could not delete testimonial on API:', e);
  }
  return filtered;
}

// ----------------------------------------------------------------------------
// SERVICES CATALOG CONSTANTS & API HELPERS
// ----------------------------------------------------------------------------
export const SERVICES_STORAGE_KEY = 'campaign_os_cms_services_v1';

export const INITIAL_CMS_SERVICES = [
  {
    id: 'srv_101',
    category: 'strategy',
    categoryLabel: 'Campaign Strategy',
    title: 'Constituency Micro-Targeting & Swing Strategy',
    slug: 'constituency-micro-targeting',
    iconName: 'BarChart3',
    description: 'Comprehensive booth-level demographic mapping, caste cluster analysis, and swing voter conversion modeling for assembly and parliamentary elections.',
    detailedDescription: 'Our flagship micro-targeting engine ingests historical polling data, demographic censuses, and live voter sentiment to segment your constituency down to individual polling booths. We identify swing clusters and build tailored 30-day conversion roadmaps.',
    pricing: '₹ 1,50,000 / Campaign',
    features: [
      'Polling booth swing voter probability scoring',
      'Historical voter turnout & margin analysis',
      'Opponent vulnerability & issue mapping',
      '30-60-90 day strategic execution roadmap'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 1,
    isPublished: true,
    ctaText: 'Request Strategy Audit'
  },
  {
    id: 'srv_102',
    category: 'strategy',
    categoryLabel: 'Campaign Strategy',
    title: '5-Pillar Election Readiness Audit',
    slug: 'election-readiness-audit',
    iconName: 'ShieldCheck',
    description: 'Systematic 100-point audit evaluating voter outreach, booth captain assignment, volunteer network density, financial compliance, and media readiness.',
    detailedDescription: 'Evaluate your campaign preparedness before the opposition does. Our 5-pillar audit benchmarks your voter contact cadence, volunteer ground density, and ECI compliance readiness.',
    pricing: '₹ 75,000 / Audit',
    features: [
      'Quantitative 0-100 Readiness Score report',
      'Weak-booth identification and alert flags',
      'ECI Model Code of Conduct risk check',
      'Resource allocation recommendation plan'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 2,
    isPublished: true,
    ctaText: 'Schedule Audit'
  },
  {
    id: 'srv_103',
    category: 'digital',
    categoryLabel: 'Digital Campaigning',
    title: 'AI Speeches, Manifestos & PR Engine',
    slug: 'ai-speeches-manifesto-pr',
    iconName: 'Sparkles',
    description: 'Generate hyper-localized rally speeches, manifesto pledges tailored to constituency wards, press releases, and multi-lingual social media content.',
    detailedDescription: 'Empower your campaign with generative AI trained on political rhetoric and regional dialects. Generate impactful speeches, manifesto bullet points, and rebuttal press statements in minutes.',
    pricing: '₹ 50,000 / Month',
    features: [
      'Regional dialect speech customization (Hindi, Awadhi, Bhojpuri, etc.)',
      'Automated press release distribution templates',
      'Social media slogan & carousel generator',
      'Real-time opposition speech rebuttal drafts'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 3,
    isPublished: true,
    ctaText: 'Activate AI Engine'
  },
  {
    id: 'srv_104',
    category: 'digital',
    categoryLabel: 'Digital Campaigning',
    title: 'WhatsApp & Social Media Broadcast Management',
    slug: 'whatsapp-social-broadcast',
    iconName: 'Megaphone',
    description: 'Targeted broadcast campaigns across WhatsApp groups, YouTube shorts, Facebook, and X to amplify candidate messages and combat fake news.',
    detailedDescription: 'Manage mass voter broadcast groups with automated slip distribution, daily video reels, and instant rumor-busting telemetry.',
    pricing: '₹ 80,000 / Month',
    features: [
      'Opt-in voter broadcast group management',
      'Infographic & video reel creation',
      'Daily digital sentiment & counter-narrative reports',
      'Viral reel production guidelines'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 4,
    isPublished: true,
    ctaText: 'Launch Broadcasts'
  },
  {
    id: 'srv_105',
    category: 'ground',
    categoryLabel: 'Ground Operations',
    title: 'Door-to-Door Canvassing & Volunteer Dispatch',
    slug: 'door-to-door-canvassing',
    iconName: 'Users',
    description: 'Deploy, train, and manage ground canvassers with GPS mobile app check-ins, voter grievance collection, and real-time door coverage tracking.',
    detailedDescription: 'Transform your grassroots volunteer network into an accountable election army with live GPS tracking, door-to-door visit logging, and grievance ticket routing.',
    pricing: '₹ 1,20,000 / Month',
    features: [
      'Booth Captain mobile app dashboard',
      'GPS-verified door-to-door visit logging',
      'Real-time voter grievance registration',
      'Canvasser daily incentive and milestone tracking'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 5,
    isPublished: true,
    ctaText: 'Deploy Ground Team'
  },
  {
    id: 'srv_106',
    category: 'ground',
    categoryLabel: 'Ground Operations',
    title: 'Polling Day GOTV (Get Out The Vote) War Room',
    slug: 'gotv-war-room-management',
    iconName: 'Globe',
    description: 'On-ground polling day command center tracking live hourly voter turnout, slip distribution, vehicle dispatch, and agent presence at every booth.',
    detailedDescription: 'The critical 12 hours of polling day demand absolute operational command. Our GOTV war room monitors hourly turnout curves and dispatches transport for unvoted supporters.',
    pricing: '₹ 2,00,000 / Election Day',
    features: [
      'Hourly booth turnout telemetry feeds',
      'Voter transport & slip assistance dispatch',
      'Polling agent emergency reporting protocol',
      'Real-time victory margin estimator'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 6,
    isPublished: true,
    ctaText: 'Setup GOTV War Room'
  },
  {
    id: 'srv_107',
    category: 'intelligence',
    categoryLabel: 'Political Intelligence',
    title: 'Voter Sentiment & Grievance AI Analysis',
    slug: 'voter-sentiment-grievance-ai',
    iconName: 'MessageSquare',
    description: 'Continuous monitoring of voter grievances (water, roads, jobs) using natural language AI to customize local promises and campaign speeches.',
    detailedDescription: 'Capture what voters are truly discussing at the ward level. AI sentiment engines cluster local complaints into actionable talking points and candidate promises.',
    pricing: '₹ 95,000 / Month',
    features: [
      'Ward-by-ward key issue priority ranking',
      'Candidate sentiment tracking vs rivals',
      'Automated grievance ticket routing to campaign team',
      'Weekly public opinion survey reports'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 7,
    isPublished: true,
    ctaText: 'Analyze Sentiment'
  },
  {
    id: 'srv_108',
    category: 'intelligence',
    categoryLabel: 'Political Intelligence',
    title: 'Opposition Intelligence & Vulnerability Mapping',
    slug: 'opposition-intelligence-mapping',
    iconName: 'Award',
    description: 'Ethical public-record analysis of rival candidates, past voting patterns, local anti-incumbency, and debate positioning guidelines.',
    detailedDescription: 'Identify opponent weak spots and track historical voting shifts to maintain proactive narrative dominance throughout the campaign cycle.',
    pricing: '₹ 1,10,000 / Campaign',
    features: [
      'Opponent speech transcript & promise analysis',
      'Historical voter betrayal index mapping',
      'Debate preparation point-by-point flashcards',
      'Crisis communications response manual'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
    displayOrder: 8,
    isPublished: true,
    ctaText: 'Access Intel'
  }
];

export function getStoredServices() {
  try {
    const saved = localStorage.getItem(SERVICES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored services:', e);
  }
  return INITIAL_CMS_SERVICES;
}

export function saveStoredServices(services) {
  try {
    localStorage.setItem(SERVICES_STORAGE_KEY, JSON.stringify(services));
    window.dispatchEvent(new CustomEvent('campaign_os_services_updated', { detail: services }));
  } catch (e) {
    console.error('Error saving services:', e);
  }
}

export async function fetchServicesApi(params = {}) {
  try {
    const queryStr = params.status ? `?status=${params.status}` : '';
    const res = await fetch(`/api/cms/services${queryStr}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        saveStoredServices(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch services from API:', e);
  }
  return getStoredServices();
}

export async function fetchPublicServicesApi() {
  try {
    const res = await fetch('/api/public/services');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch public services from API:', e);
  }
  return getStoredServices().filter(s => s.isPublished !== false);
}

export async function fetchPublicServiceBySlugApi(slug) {
  try {
    const res = await fetch(`/api/public/services/${encodeURIComponent(slug)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch service by slug from API:', e);
  }
  const found = getStoredServices().find(s => s.slug === slug && s.isPublished !== false);
  return found || null;
}

export async function createOrUpdateServiceApi(service) {
  const current = getStoredServices();
  const isEditing = current.some(s => s.id === service.id);
  const id = service.id || `srv-${Date.now()}`;
  const title = service.title || 'AI Election Service';
  const slug = service.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const updatedObj = {
    ...service,
    id,
    title,
    slug,
    displayOrder: parseInt(service.displayOrder || 1, 10),
    isPublished: service.isPublished !== false,
    features: Array.isArray(service.features) ? service.features : (typeof service.features === 'string' ? service.features.split('\n').filter(Boolean) : [])
  };

  let updatedList;
  if (isEditing) {
    updatedList = current.map(s => s.id === id ? { ...s, ...updatedObj, updatedAt: new Date().toISOString() } : s);
  } else {
    updatedList = [...current, { ...updatedObj, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  }

  saveStoredServices(updatedList);

  try {
    await fetch('/api/cms/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedObj)
    });
  } catch (e) {
    console.warn('Could not sync service to API:', e);
  }
  return updatedList;
}

export async function deleteServiceApi(id) {
  const current = getStoredServices();
  const filtered = current.filter(s => s.id !== id);
  saveStoredServices(filtered);

  try {
    await fetch(`/api/cms/services/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.warn('Could not delete service on API:', e);
  }
  return filtered;
}

// ----------------------------------------------------------------------------
// ABOUT SECTIONS CONSTANTS & API HELPERS
// ----------------------------------------------------------------------------
export const ABOUT_STORAGE_KEY = 'campaign_os_cms_about_v1';

export const INITIAL_CMS_ABOUT_SECTIONS = [
  {
    id: 'about-intro',
    sectionKey: 'introduction',
    title: 'The Next-Generation Electoral Intelligence & Campaign Command OS',
    subtitle: 'Empowering political leaders, candidates, and grassroots campaign cadres with cutting-edge data science and AI.',
    content: 'AI Election Campaign OS is purpose-built for the complexities of modern democratic campaigns. Uniting booth-level demographic polling, real-time GPS volunteer telemetry, and generative AI speech synthesis into a single unified war room.',
    imageUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    badge: 'About AI Election Campaign OS',
    displayOrder: 1,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-mission',
    sectionKey: 'mission',
    title: 'Our Mission: Modernizing Democratic Participation Through Precision Intelligence',
    subtitle: 'Democratizing sophisticated data analytics for every grassroots candidate and political party.',
    content: 'We believe every candidate deserves access to world-class campaign strategy, predictive swing-voter polling, and disciplined execution tools—transforming political outreach from guesswork into a science.',
    imageUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1200&q=80',
    badge: 'Our Core Mission',
    displayOrder: 2,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-vision',
    sectionKey: 'vision',
    title: 'Our Vision: Transparent, Data-Backed, and Issue-Focused Elections',
    subtitle: 'Shaping the future of political campaigns across Vidhan Sabha and Lok Sabha constituencies.',
    content: 'Envisioning an electoral landscape where campaigns are fought on constructive policy manifestos, authentic voter engagement, and rapid response to grassroots civic grievances.',
    imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    badge: 'Long-Term Vision',
    displayOrder: 3,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-ai',
    sectionKey: 'ai_technology',
    title: 'Advanced Generative AI & Secure Electoral Cloud Architecture',
    subtitle: 'Powered by Gemini 3.6 Flash and ISO 27001 secure PostgreSQL infrastructure.',
    content: 'Our proprietary AI models generate localized rally speeches in 12 regional Indian languages, draft tailored candidate manifestos, and monitor social sentiment spikes in real time while maintaining strict DPDP Act 2023 compliance.',
    imageUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    badge: 'AI & Technology Stack',
    displayOrder: 4,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-capabilities',
    sectionKey: 'core_capabilities',
    title: 'Core Campaign Capabilities & Command Suites',
    subtitle: 'Everything your war room needs to dominate polling booths.',
    content: 'From booth-level turnout tracking and digital voter slip distribution to automated ECI expenditure accounting and opposition research radars.',
    imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
    badge: 'Platform Modules',
    displayOrder: 5,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-methodology',
    sectionKey: 'methodology',
    title: 'The 4-Wave Campaign Methodology',
    subtitle: 'A structured, battle-tested roadmap from day 1 to polling day.',
    content: 'Phase 1: Constituency Baseline Audit & Voter Clustering. Phase 2: Ground Volunteer Mobilization & Panna Pramukh Appointing. Phase 3: High-Velocity Digital Outreach & Rally Execution. Phase 4: Polling Day 3-Wave Turnout Maximization.',
    imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
    badge: 'Proven Methodology',
    displayOrder: 6,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-values',
    sectionKey: 'values',
    title: 'Our Guiding Democratic Values',
    subtitle: 'Integrity, Data Sovereignty, and Unwavering Electoral Transparency.',
    content: 'Candidate data sovereignty is absolute. We guarantee zero third-party data monetization, full ECI Model Code of Conduct compliance, and rigorous cryptographic security.',
    imageUrl: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80',
    badge: 'Core Principles',
    displayOrder: 7,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-milestones',
    sectionKey: 'milestones',
    title: 'Milestones & Track Record of Electoral Victories',
    subtitle: 'Over 450+ successful campaigns managed across Lok Sabha, Vidhan Sabha, and Municipal elections.',
    content: 'Founded by senior political strategists and AI engineers, our platform has powered historic electoral breakthroughs with average swing voter conversion rates exceeding 18%.',
    imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
    badge: 'Milestones',
    displayOrder: 8,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-team',
    sectionKey: 'team',
    title: 'Leadership & Electoral Strategy Experts',
    subtitle: 'A multidisciplinary team of veteran campaign directors, data scientists, and security engineers.',
    content: 'Our advisory board includes former Chief Electoral Officers, Supreme Court constitutional counsels, and top-tier data architects dedicated to ethical campaign technology.',
    imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
    badge: 'Leadership',
    displayOrder: 9,
    status: 'active',
    metaJson: {}
  },
  {
    id: 'about-cta',
    sectionKey: 'cta',
    title: 'Ready to Transform Your Constituency Campaign?',
    subtitle: 'Deploy your dedicated secure AI war room in under 2 hours.',
    content: 'Connect with our strategy team for a confidential constituency consultation and live platform demonstration.',
    imageUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1200&q=80',
    badge: 'Get Started',
    displayOrder: 10,
    status: 'active',
    metaJson: {}
  }
];

export function getStoredAbout() {
  try {
    const saved = localStorage.getItem(ABOUT_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(s => s.sectionKey !== 'page_settings' && s.id !== 'about_page_settings');
      }
    }
  } catch (e) {
    console.warn('Error reading stored about sections:', e);
  }
  return INITIAL_CMS_ABOUT_SECTIONS.filter(s => s.sectionKey !== 'page_settings' && s.id !== 'about_page_settings');
}

export function saveStoredAbout(sections) {
  try {
    const clean = Array.isArray(sections)
      ? sections.filter(s => s.sectionKey !== 'page_settings' && s.id !== 'about_page_settings')
      : [];
    safeSetLocalStorage(ABOUT_STORAGE_KEY, clean);
    window.dispatchEvent(new CustomEvent('campaign_os_about_updated', { detail: clean }));
  } catch (e) {
    console.error('Error saving about sections:', e);
  }
}

export async function fetchAboutSettingsApi() {
  try {
    const res = await fetch('/api/cms/about/settings');
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch about settings from API:', e);
  }
  return null;
}

export async function saveAboutSettingsApi(settings) {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    const res = await fetch('/api/cms/about/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(settings)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('campaign_os_about_settings_updated', { detail: data.data }));
        }
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not save about settings:', e);
  }
  return null;
}

export async function fetchAboutApi(params = {}) {
  try {
    const queryStr = params.status ? `?status=${params.status}` : '';
    const res = await fetch(`/api/cms/about${queryStr}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const clean = data.data.filter(s => s.sectionKey !== 'page_settings' && s.id !== 'about_page_settings');
        saveStoredAbout(clean);
        return clean;
      }
    }
  } catch (e) {
    console.warn('Could not fetch about sections from API:', e);
  }
  return getStoredAbout();
}

export async function createOrUpdateAboutApi(section) {
  const current = getStoredAbout();
  const isEditing = current.some(s => s.id === section.id);
  const id = section.id || `about-${Date.now()}`;
  const updatedObj = {
    ...section,
    id,
    displayOrder: parseInt(section.displayOrder ?? 1, 10),
    status: section.status || 'active'
  };

  let updatedList;
  if (isEditing) {
    updatedList = current.map(s => s.id === id ? { ...s, ...updatedObj, updatedAt: new Date().toISOString() } : s);
  } else {
    updatedList = [...current, { ...updatedObj, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  }

  saveStoredAbout(updatedList);

  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    await fetch('/api/cms/about', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(updatedObj)
    });
  } catch (e) {
    console.warn('Could not sync about section to API:', e);
  }
  return updatedList;
}

export async function deleteAboutApi(id) {
  const current = getStoredAbout();
  const filtered = current.filter(s => s.id !== id);
  saveStoredAbout(filtered);

  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    await fetch(`/api/cms/about/${id}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
  } catch (e) {
    console.warn('Could not delete about section on API:', e);
  }
  return filtered;
}

// ----------------------------------------------------------------------------
// SUCCESS STORIES MANAGEMENT
// ----------------------------------------------------------------------------
export const SUCCESS_STORY_CATEGORIES = [
  { code: 'seq-lok-sabha', label: 'Lok Sabha' },
  { code: 'seq-assembly', label: 'Assembly' },
  { code: 'seq-mlc', label: 'MLC' },
  { code: 'seq-municipal', label: 'Municipal' },
  { code: 'seq-panchayat', label: 'Panchayat' },
  { code: 'crud', label: 'CRUD' }
];

export function getStoryCategoryLabel(codeOrLabel) {
  if (!codeOrLabel) return 'Assembly';
  const match = SUCCESS_STORY_CATEGORIES.find(c => c.code === codeOrLabel || c.label === codeOrLabel);
  return match ? match.label : codeOrLabel;
}

export function getStoryCategoryCode(codeOrLabel) {
  if (!codeOrLabel) return 'seq-assembly';
  const match = SUCCESS_STORY_CATEGORIES.find(c => c.code === codeOrLabel || c.label === codeOrLabel);
  return match ? match.code : 'seq-assembly';
}

export const INITIAL_SUCCESS_STORIES = [
  {
    id: 'story-1',
    category: 'seq-assembly',
    categoryLabel: 'Assembly',
    electionType: 'Assembly',
    partyOrCandidate: 'Progressive Front',
    title: 'Varanasi South Assembly Election 2026',
    description: 'Deployed AI booth-level sentiment tracking and localized Hindi speech engine to flip 38 swing polling booths in Assi & Godowlia wards.',
    population: '385,000',
    votersReached: '310,000',
    outcomeResult: 'Won by 18,420 Margin (+14% Shift)',
    displayOrder: 1,
    isPublished: true
  },
  {
    id: 'story-2',
    category: 'seq-municipal',
    categoryLabel: 'Municipal',
    electionType: 'Municipal',
    partyOrCandidate: 'Independent Candidate',
    title: 'Gorakhpur Urban Municipal Ward 14',
    description: 'Used citizen grievance tracking and hyper-local sanitation issue campaigns to defeat 2-term incumbent candidate.',
    population: '62,000',
    votersReached: '48,500',
    outcomeResult: 'Won by 3,840 Margin (First Time Victory)',
    displayOrder: 2,
    isPublished: true
  },
  {
    id: 'story-3',
    category: 'seq-lok-sabha',
    categoryLabel: 'Lok Sabha',
    electionType: 'Lok Sabha',
    partyOrCandidate: 'National Coalition',
    title: 'Lucknow Parliamentary Constituency 2024',
    description: 'Executed multi-channel digital canvassing and real-time war room telemetry across 2,100 booths to secure decisive victory.',
    population: '1,950,000',
    votersReached: '1,420,000',
    outcomeResult: 'Won by 142,500 Margin (+18% Turnout)',
    displayOrder: 3,
    isPublished: true
  },
  {
    id: 'story-4',
    category: 'seq-panchayat',
    categoryLabel: 'Panchayat',
    electionType: 'Panchayat',
    partyOrCandidate: 'Jan Shakti Front',
    title: 'Lucknow Central Ward 22 Panchayat',
    description: 'Offline volunteer sync ensured zero voter drop-offs despite poor network connectivity in outer rural wards.',
    population: '18,500',
    votersReached: '15,200',
    outcomeResult: 'Won by 1,240 Margin',
    displayOrder: 4,
    isPublished: true
  }
];

export function getStoredSuccessStories() {
  try {
    const data = localStorage.getItem('campaign_os_success_stories');
    if (data) return JSON.parse(data);
  } catch (e) {
    console.error('Error reading success stories from storage:', e);
  }
  return INITIAL_SUCCESS_STORIES;
}

export function saveStoredSuccessStories(stories) {
  try {
    safeSetLocalStorage('campaign_os_success_stories', stories);
    window.dispatchEvent(new CustomEvent('campaign_os_success_stories_updated', { detail: stories }));
  } catch (e) {
    console.error('Error saving success stories to storage:', e);
  }
}

export async function fetchPublicSuccessStoriesApi(categoryFilter = 'All') {
  try {
    const queryStr = categoryFilter && categoryFilter !== 'All' ? `?category=${encodeURIComponent(categoryFilter)}` : '';
    const res = await fetch(`/api/success-stories${queryStr}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch public success stories from API:', e);
  }
  return getStoredSuccessStories().filter(s => s.isPublished && (categoryFilter === 'All' || s.category === categoryFilter || s.categoryLabel === categoryFilter || s.electionType === categoryFilter));
}

export async function fetchAdminSuccessStoriesApi(categoryFilter = 'All') {
  try {
    const queryStr = categoryFilter && categoryFilter !== 'All' ? `?category=${encodeURIComponent(categoryFilter)}` : '';
    const res = await fetch(`/api/admin/success-stories${queryStr}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        saveStoredSuccessStories(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch admin success stories from API:', e);
  }
  return getStoredSuccessStories();
}

export async function createOrUpdateSuccessStoryApi(story) {
  const current = getStoredSuccessStories();
  const id = story.id || `story-${Date.now()}`;
  const isEditing = current.some(s => s.id === id);

  const category = getStoryCategoryCode(story.category || story.categoryLabel || story.electionType);
  const categoryLabel = getStoryCategoryLabel(category);

  const updatedObj = {
    ...story,
    id,
    category,
    categoryLabel,
    electionType: categoryLabel,
    partyOrCandidate: story.partyOrCandidate || story.party_or_candidate || '',
    title: story.title || 'Untitled Candidate Success Story',
    description: story.description || story.summary || '',
    population: story.population || 'N/A',
    votersReached: story.votersReached || story.voters_reached || 'N/A',
    outcomeResult: story.outcomeResult || story.outcome_result || 'N/A',
    displayOrder: parseInt(story.displayOrder ?? story.display_order ?? 1, 10),
    isPublished: story.isPublished !== undefined ? Boolean(story.isPublished) : (story.is_published !== undefined ? Boolean(story.is_published) : true)
  };

  let updatedList;
  if (isEditing) {
    updatedList = current.map(s => s.id === id ? { ...s, ...updatedObj, updatedAt: new Date().toISOString() } : s);
  } else {
    updatedList = [...current, { ...updatedObj, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  }

  saveStoredSuccessStories(updatedList);

  try {
    const res = await fetch('/api/admin/success-stories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedObj)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        // Refresh full list from backend
        const refreshed = await fetchAdminSuccessStoriesApi();
        return refreshed;
      }
    }
  } catch (e) {
    console.warn('Could not sync success story to API:', e);
  }
  return updatedList;
}

export async function deleteSuccessStoryApi(id) {
  const current = getStoredSuccessStories();
  const filtered = current.filter(s => s.id !== id);
  saveStoredSuccessStories(filtered);

  try {
    await fetch(`/api/admin/success-stories/${id}`, { method: 'DELETE' });
  } catch (e) {
    console.warn('Could not delete success story on API:', e);
  }
  return filtered;
}


// ----------------------------------------------------------------------------
// ABOUT TEAM CRUD HELPERS
// ----------------------------------------------------------------------------
export const TEAM_STORAGE_KEY = 'campaign_os_about_team';
export const INITIAL_CMS_ABOUT_TEAM = [];

export function getStoredTeam() {
  try {
    const saved = localStorage.getItem(TEAM_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored team:', e);
  }
  return INITIAL_CMS_ABOUT_TEAM;
}

export function saveStoredTeam(team) {
  try {
    safeSetLocalStorage(TEAM_STORAGE_KEY, team);
    window.dispatchEvent(new CustomEvent('campaign_os_team_updated', { detail: team }));
  } catch (e) {
    console.error('Error saving team:', e);
  }
}

export async function fetchTeamApi() {
  try {
    const res = await fetch('/api/cms/about/team');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        saveStoredTeam(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch team from API:', e);
  }
  return getStoredTeam();
}

export async function createOrUpdateTeamApi(member) {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    const res = await fetch('/api/cms/about/team', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(member)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        return await fetchTeamApi();
      }
    }
  } catch (e) {
    console.warn('Could not sync team to backend:', e);
  }
  return getStoredTeam();
}

export async function deleteTeamApi(id) {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    await fetch(`/api/cms/about/team/${id}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    return await fetchTeamApi();
  } catch (e) {
    console.warn('Could not delete team member on API:', e);
  }
  return getStoredTeam();
}

// ----------------------------------------------------------------------------
// ABOUT SPECIALISTS CRUD HELPERS
// ----------------------------------------------------------------------------
export const SPECIALISTS_STORAGE_KEY = 'campaign_os_about_specialists';
export const INITIAL_CMS_ABOUT_SPECIALISTS = [];

export function getStoredSpecialists() {
  try {
    const saved = localStorage.getItem(SPECIALISTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn('Error reading stored specialists:', e);
  }
  return INITIAL_CMS_ABOUT_SPECIALISTS;
}

export function saveStoredSpecialists(specialists) {
  try {
    safeSetLocalStorage(SPECIALISTS_STORAGE_KEY, specialists);
    window.dispatchEvent(new CustomEvent('campaign_os_specialists_updated', { detail: specialists }));
  } catch (e) {
    console.error('Error saving specialists:', e);
  }
}

export async function fetchSpecialistsApi() {
  try {
    const res = await fetch('/api/cms/about/specialists');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        saveStoredSpecialists(data.data);
        return data.data;
      }
    }
  } catch (e) {
    console.warn('Could not fetch specialists from API:', e);
  }
  return getStoredSpecialists();
}

export async function createOrUpdateSpecialistsApi(specialist) {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    const res = await fetch('/api/cms/about/specialists', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(specialist)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        return await fetchSpecialistsApi();
      }
    }
  } catch (e) {
    console.warn('Could not sync specialist to backend:', e);
  }
  return getStoredSpecialists();
}

export async function deleteSpecialistsApi(id) {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
  try {
    await fetch(`/api/cms/about/specialists/${id}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    return await fetchSpecialistsApi();
  } catch (e) {
    console.warn('Could not delete specialist on API:', e);
  }
  return getStoredSpecialists();
}
