/* =====================================================================
   CONTENT — edit everything about you here.
   Every entry needs: id, type. "template" is optional: if it's missing,
   the entry uses the template named after its type.
   Lines starting with "TODO " show as dashed "edit me" placeholders.

   Images: give a project  image: '/projects/name.jpg'  and put the file in
   public/projects/. It shows when the row opens, and faintly behind the row
   on hover. If the file isn't there yet, nothing shows (no broken image).
   ===================================================================== */
export const CONTENT = {
  name: 'Sam',
  fullName: 'Samuel Nwabiani',                 // used on the résumé
  kicker: '0 m · Lagos, on the shoreline',
  role: 'IT & security · Open to IT roles and creative tech',
  lede: "I've spent the last few years keeping computers, networks and people on speaking terms. On the side I build things: a job-search toolkit for newcomers, and the store behind my father's fashion brand.",
  email: 'snwabiani@gmail.com',
  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/samuel-nwabiani/' },
    { label: 'GitHub', href: 'https://github.com/Gozi1' },
    { label: 'letterreal.ca', href: 'https://letterreal.ca' },
    { label: 'wandizi.com', href: 'https://wandizi.com' },
  ],

  about: {
    id: 'about', type: 'about', tone: 'light',
    title: "Hi, I'm Sam.",
    paragraphs: [
      "My background is in Computer Engineering, with experience across IT support, cybersecurity and web development. I've spent the last few years working with technology, troubleshooting problems, and figuring out systems I didn't always understand when I first encountered them.",
      "Outside of traditional IT, I build things. I'm the founder of LetterReal, a tool helping newcomers create better job applications, and I work alongside my family on Wandizi, an African fashion brand.",
      "I enjoy learning how things work, especially when I don't already know the answer. Give me an unfamiliar problem and I'll probably spend an unreasonable amount of time figuring it out.",
      "I'm based in Lagos and open to new roles, in IT or somewhere more creative, remote or on-site. If that sounds like your team, the contact details are at the bottom.",
      "Anyway, welcome. You're reading this under the sea."
    ]
  },

  jobs: [
    { id: 'letterreal-ops', type: 'job', title: 'Founder & IT Operations Lead', org: 'LetterReal (letterreal.ca)',
      when: '2026–', dates: 'Jan 2026 – Present', place: 'Remote',
      blurb: 'Running the full production environment and user support for a live SaaS platform.',
      tags: ['Operations', 'SaaS'],
      summary: 'I run every technical side of LetterReal: hosting, database, payments, identity, support and security reviews for institutional partners.',
      highlights: [
        'Administer the full production environment: Vercel hosting and deployments, Supabase (PostgreSQL) database, Stripe payments and domain/DNS configuration',
        'Manage identity and access, including passwordless magic-link and Google OAuth sign-in, user accounts and access issues',
        'Provide end-user support by email for login, account and billing issues, and deliver product walkthroughs and training to employment counsellors',
        'Completed security and privacy questionnaires for UTM and York University (authentication, data residency, FIPPA, accessibility), and ran a risk review that flagged hosting-region and backup gaps for remediation',
        'Automated document analysis with the Claude API, and maintain technical documentation and release testing for each update',
        'Ran a technical site audit (SEO / GEO / AEO) to improve search visibility and listed the platform on 35+ software directories'],
      tools: ['Vercel', 'Supabase (PostgreSQL)', 'Stripe', 'DNS', 'OAuth', 'Claude API'] },
    { id: 'r2-unified', type: 'job', label: 'Full-time', title: 'IT Support Analyst', org: 'R2 Unified Technologies',
      when: '2025', dates: 'Jan 2025 – Dec 2025', place: 'Mississauga, Canada',
      blurb: 'Tier 1/2 support for client businesses across Microsoft 365, identity, networks and security.',
      tags: ['Support', 'Microsoft 365'],
      summary: 'Tier 1/2 support for multiple client businesses, by ticket and remote session, across network, application and authentication issues.',
      highlights: [
        'Delivered Tier 1/2 support, resolving 10+ tickets daily, including high-priority incidents, via ticketing systems and remote RDP/Webex sessions',
        'Administered Microsoft 365 and Exchange: accounts, mailbox permissions, message traces, offboarding',
        'Managed Entra ID and on-prem Active Directory, Intune endpoint compliance, and security investigations with Microsoft Defender and SentinelOne',
        'Configured and troubleshot Palo Alto firewalls, VMware vCenter/ESXi/Horizon and occasionally Cisco CUCM/UCCX; supported Webex and Teams for multiple clients',
        'Ran email security with Proofpoint and Mimecast and monitoring with LogicMonitor; wrote several SOPs with annotated screenshots for recurring issues'],
      tools: ['Microsoft 365', 'Exchange', 'Entra ID', 'Active Directory', 'Intune', 'Microsoft Defender', 'SentinelOne', 'Proofpoint', 'Mimecast', 'Palo Alto firewalls', 'VMware vCenter/ESXi/Horizon', 'LogicMonitor', 'Cisco CUCM/UCCX', 'Webex', 'Teams', 'RDP'] },
    { id: 'e-panzer', type: 'job', label: 'Internship', title: 'Cyber Security Analyst', org: 'E-Panzer',
      when: '2024', dates: 'Jan 2024 – Dec 2024', place: 'Remote',
      blurb: 'Incident documentation, vulnerability tracking and endpoint protection.',
      tags: ['Security', 'Internship'],
      summary: 'Security analyst work: documenting incidents, tracking vulnerabilities to remediation, and detecting threats on endpoints.',
      highlights: [
        'Documented security incidents and tracked vulnerability remediation through JIRA reports',
        'Used Cisco Secure Endpoint (EDR) and AnyConnect to detect malware and block malicious domains',
        'Configured a phishing protection tool that filtered malicious email before it reached users',
        'Ran vulnerability assessments and penetration tests, logging each finding as a JIRA ticket'],
      tools: ['JIRA', 'Cisco Secure Endpoint', 'Cisco AnyConnect', 'MITRE ATT&CK', 'SIEM', 'Fortinet'] },
    { id: 'pro-consulting', type: 'job', label: 'Internship', title: 'Support Developer', org: 'PRO Computer Consulting Inc',
      when: '2021–22', dates: 'Jul 2021 – Apr 2022', place: 'Toronto, Canada',
      blurb: "Testing, data recovery and system support for a consulting firm's clients.",
      tags: ['Support', 'Development', 'Internship'],
      summary: 'Part developer, part support: testing features for a codebase revamp, and recovering and restoring client systems.',
      highlights: [
        'Tested 12+ features with Cypress while helping senior developers revamp the codebase',
        'Recovered data and restored an average of 6 Linux/Windows workstations and servers weekly',
        'Built a self-help knowledge base that cut ticket volume by 25%'],
      tools: ['Cypress', 'Linux', 'Windows'] },
  ],

  // Work outside tech: one quiet line under Work, and a short section on the résumé.
  earlier: [
    { what: 'Canvasser', where: 'New Majority', when: '2023', note: 'Spoke with 150+ people a day, explaining complex topics in plain language' },
    { what: 'Fundraising Representative', where: 'Stratcom', when: '2021–22', note: 'Contacted 40+ people a day and secured 7+ donations a day' },
  ],

  training: [
    { what: 'Degree in Computer Engineering', where: 'Mohawk College', when: '2017–21' },
    { what: 'Diploma in Cybersecurity', where: 'Toronto School of Management', when: '2021–22' },
    { what: 'Diploma in Web Development', where: 'Lighthouse Labs', when: '2022–23' },
    { what: 'AZ-900', where: 'Microsoft Azure Fundamentals', when: '' },
    { what: 'AB-900', where: 'Microsoft 365 Copilot & Agent Administration Fundamentals', when: 'In progress' },
  ],

  projects: [
    { id: 'letterreal', type: 'project', title: 'LetterReal', org: 'letterreal.ca',
      when: 'Live', status: 'Live since June 2026', role: 'Founder and sole operator: product, development, marketing and partner sales',
      blurb: 'An AI job-search toolkit for Canadian newcomers and recent graduates.',
      tags: ['Product', 'AI', 'Solo'],
      summary: 'Helps people write tailored cover letters, score and improve their résumés against a specific job posting, and track their applications. I designed, built and run it on my own.',
      highlights: [
        "Built an ATS scanner that grades how well a résumé backs up each requirement in the job description, quoting the exact résumé line as evidence. The major competitors don't do this.",
        'Designed a multi-model AI pipeline: Claude Sonnet does the judging, Claude Haiku extracts the job details',
        'Completed vendor intake for the UTM and York University career centres, listed the product on 35+ SaaS directories, and built a 48-contact partner pipeline'],
      stack: ['Next.js', 'React', 'TypeScript', 'Supabase', 'Stripe', 'Vercel', 'Anthropic Claude API'],
      image: '/projects/letterreal.jpg',
      link: { href: 'https://letterreal.ca', label: 'Visit letterreal.ca' } },
    { id: 'wandizi', type: 'project', title: 'Wandizi', org: 'wandizi.com',
      when: 'Ongoing', status: 'Ongoing', role: 'Technical and marketing lead',
      blurb: 'African fashion e-commerce brand on Shopify.',
      tags: ['Shopify', 'E-commerce', 'Family'],
      summary: 'I run the technical and marketing side of the store, from site structure to SEO and ads.',
      highlights: [
        'Rebuilt the About Us page as a custom Shopify Liquid section',
        'Restructured the layout of every page so the whole store reads as one consistent brand',
        "Set up the store's collections, navigation, Google Ads and Instagram Shop",
        "Ran a full SEO audit and reviewed the outside agency's SEO work"],
      stack: ['Shopify', 'Liquid', 'Google Ads', 'Instagram Shop'],
      image: '/projects/wandizi.jpg',
      link: { href: 'https://wandizi.com', label: 'Visit wandizi.com' } },
  ],

  hobbies: [
    { id: 'music', type: 'hobby', template: 'music', title: 'Songwriting', org: 'Bluesy rap, made in FL Studio',
      when: 'Paused', blurb: 'On a break, not retired.', tags: ['Writing', 'Production'],
      songs: [ { name: 'Black Hole', note: 'Fast rap that keeps switching cadence. Written, produced and mixed in FL Studio.' },
               { name: 'Love Us Again', note: 'Slow-burning R&B/rap, still in progress.' } ],
      link: { href: 'https://soundcloud.com/thesanesam', label: 'Listen on SoundCloud' } },
    { id: 'manga', type: 'hobby', title: 'Manga', org: 'And manhwa, and light novels',
      when: 'Always', blurb: 'Power fantasies on one shelf, emotional wrecking balls on the other.', tags: ['Reading'],
      story: [
        "Half of what I read is power fantasy: Solo Leveling, The Gamer, Eleceed, The Beginning After the End, and almost every isekai and reverse isekai known to man. Someone starts at the bottom and levels up one fight at a time, and it never gets old.",
        "The other half is there to wreck me. Vinland Saga, about a man learning he has no enemies. Your Lie in April, about music, grief and first love all at once. Romance and psychology: the stories that stay with you for a week after the last chapter."
      ],
      quote: '' },
  ],

  // The résumé row in the deep. It shows only what the page above doesn't (the summary and
  // the skills, grouped), plus the download. Put a PDF at public/resume.pdf and "Download"
  // serves that; without one, it saves a one-page version built from the content above.
  resume: [
    { id: 'resume', type: 'resume', title: 'Résumé', org: 'The whole dive, on one page',
      when: 'CV', blurb: 'The short version, and a copy to take with you.', pdf: '/resume.pdf',
      summary: 'IT Support Analyst focused on Microsoft 365 administration across Entra ID, Intune, Exchange and endpoint security, with hands-on web and cloud experience and AI tools in daily use for automation.',
      skills: [
        { group: 'IT infrastructure & security', items: ['Microsoft 365 / Exchange Admin Center', 'Entra ID (Azure AD)', 'Active Directory', 'Intune', 'Microsoft Defender', 'SentinelOne', 'Proofpoint', 'Mimecast', 'Palo Alto firewalls', 'VMware vCenter/ESXi/Horizon', 'LogicMonitor', 'Cisco CUCM/UCCX', 'Webex', 'Teams', 'RDP', 'Ticketing systems'] },
        { group: 'Web, cloud & SEO', items: ['Vercel', 'Supabase (PostgreSQL)', 'Stripe', 'DNS', 'OAuth', 'Next.js', 'React', 'Technical SEO / GEO / AEO audits'] },
        { group: 'AI tools', items: ['Claude API', 'Claude Code', 'Prompt engineering for automation and documentation'] },
        { group: 'Languages', items: ['Python', 'JavaScript / TypeScript', 'SQL', 'C++'] },
      ] },
  ],
};
