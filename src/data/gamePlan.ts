// ABOUTME: Content of "The Game Plan" conference networking guide, structured section by section.
// ABOUTME: Text follows Teneika's Google Doc; inline strings use **bold**, *italic* and [text](url) only.

/** Inline strings support **bold**, *italic* and [label](url). Nothing else is parsed. */
export type Inline = string;

export interface ListItem {
  text: Inline;
  children?: Array<Inline | ListItem>;
}

export type GamePlanBlock =
  | { type: 'paragraph'; text: Inline }
  | { type: 'heading'; text: Inline }
  | { type: 'list'; items: Array<Inline | ListItem>; ordered?: boolean }
  | {
      type: 'table';
      caption?: Inline;
      headers: Inline[];
      rows: Inline[][];
      /** Index of the column that holds a row's label, rendered as a row header. */
      rowHeaderColumn?: number;
    }
  | { type: 'scale'; title: Inline; levels: Array<{ label: Inline; text: Inline }> }
  | { type: 'cards'; cards: Array<{ title: Inline; items: Inline[] }> }
  | { type: 'callout'; tone: 'tip' | 'note'; title?: Inline; text: Inline }
  | { type: 'template'; title: Inline; text: string }
  | { type: 'questions'; title: Inline; questions: Inline[]; footer?: Inline }
  | { type: 'image'; src: string; alt: string; caption?: Inline; size?: 'sm' | 'md' | 'lg' };

export interface GamePlanChapter {
  id: string;
  title: string;
  summary: string;
}

export interface GamePlanSection {
  id: string;
  chapterId: string;
  title: string;
  /** Small label above the title, when the doc groups a section under a sub-heading. */
  eyebrow?: string;
  blocks: GamePlanBlock[];
}

export const GAME_PLAN_PATH = '/resources/game-plan';
export const GAME_PLAN_PDF = '/downloads/the-game-plan.pdf';
export const GAME_PLAN_WORKSHEET =
  'https://docs.google.com/document/d/1vm8N7zvSZccKI14yg3TMHQJNBCAjPN5QzDFOih0MD3Y/edit?tab=t.0';
const RESUME_TEMPLATE = 'https://docs.google.com/document/d/1CKGglaXyYad16IFiYSDpGd2ofro5dYmi4eD1JNeHkD4/';
const COFFEE_CHAT_THREAD = 'https://x.com/teneikaask_you/status/1479558842086215682';
const OUTREACH_THREAD = 'https://x.com/teneikaask_you/status/1446542063399489537';
const ALPHABET_2023_AR =
  'https://abc.xyz/assets/52/88/5de1d06943cebc569ee3aa3a6ded/goog023-alphabet-2023-annual-report-web-1.pdf';
const MICROSOFT_2023_AR = 'https://www.microsoft.com/investor/reports/ar23/index.html';

const img = (name: string) => `/game-plan/${name}.webp`;

export const gamePlanTitle = 'The Game Plan';
export const gamePlanTagline = 'Connect, Cultivate, Compete';
export const gamePlanIntro =
  'A step by step guide to getting the most out of a conference: picking the right one, preparing your story, researching the companies that matter to you, and working the floor with a plan.';

export const gamePlanChapters: GamePlanChapter[] = [
  {
    id: 'the-arena',
    title: 'The Arena',
    summary: 'Choose a conference that fits your goals before you commit your time.',
  },
  {
    id: 'your-strategy',
    title: 'Your Strategy',
    summary: 'Know yourself, close your gaps, and get your networking tools and pitch ready.',
  },
  {
    id: 'the-teams',
    title: 'The Teams',
    summary: 'Research sponsors, build your target company list, and pick your sessions.',
  },
  {
    id: 'game-time',
    title: 'Game Time!',
    summary: 'Run your plays on site, take care of yourself, and keep the momentum after.',
  },
];

export const gamePlanSections: GamePlanSection[] = [
  // ---------------------------------------------------------------- The Arena
  {
    id: 'conference-selection',
    chapterId: 'the-arena',
    title: 'Conference Selection',
    blocks: [
      {
        type: 'list',
        items: [
          {
            text: '**Who’s the Conference Organizer?**',
            children: [
              'What’s their mission? Is it exposure? Connecting? Hiring? This is good to know for expectations.',
              'Identify target outcomes to see if they align: Learning, networking, recruiting, or industry exposure.',
              'Assess alignment with your career goals. Is this something you want to attend to further your career?',
            ],
          },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Check for Resume Upload/Drops/Banks',
        text: `Upload your resume ASAP. This creates more opportunities, like one-on-one sessions, on-site interviews and mentoring sessions! [Here’s my resume template if needed.](${RESUME_TEMPLATE})`,
      },
    ],
  },

  // ------------------------------------------------------------ Your Strategy
  {
    id: 'self-inventory',
    chapterId: 'your-strategy',
    title: 'Self-Inventory',
    blocks: [
      {
        type: 'questions',
        title: 'Assess your current career, ask yourself questions like:',
        questions: [
          'What is your job title and skill set? Are any of these transferable skills?',
          'What are your key achievements? What was the impact? What feedback did you receive?',
          'Who do you work with daily, weekly, and monthly (roles/levels)?',
          'What do you love doing? What do you hate doing?',
          'What activities make you lose track of time because you enjoy them?',
          'What are you currently motivated by in your current role?',
          'What challenges have you overcome, how?',
          'What professional tools, systems, or technologies do you excel at using?',
        ],
      },
      {
        type: 'questions',
        title: 'Understand where you want your future career to go by asking:',
        questions: [
          'What roles or industries interest you? Why do they interest you?',
          'What does your ideal workday look like? Think of environment, interactions, and workload.',
          'What new skills or connections are needed to get there?',
          'Are you willing to upskill or train yourself in any missing skills?',
          'What type of company culture do you look for? Does it align to your values and goals?',
          'Who are your role models in the industry? Why do they inspire you?',
        ],
      },
      { type: 'heading', text: 'Create Your Profile' },
      {
        type: 'paragraph',
        text: `This is what you can share with any recruiter, hiring manager, or connection you are meeting in person or virtually, it gives them a quick overview of your background and experience. **Create yours in the [worksheet](${GAME_PLAN_WORKSHEET}).**`,
      },
      {
        type: 'cards',
        cards: [
          {
            title: 'Example profile: Data Science',
            items: [
              '**Certifications:** Certified Data Analyst (CDA), Product Management Professional (PMP), Certified Digital Marketing Specialist, Advanced SQL for Data Analysis, Tableau Desktop Specialist',
              '**Technical Background:** 6+ years of professional experience in data science, analytics, and predictive modeling.',
              'Designed customer segmentation frameworks leveraging SQL and Tableau for actionable insights.',
              'Developed advanced predictive models using Python to improve forecasting accuracy by 35%.',
              'Proficient in SQL, Power BI, Tableau, Salesforce, Excel, Python, JavaScript, Git, Docker.',
              '**Education:** B.S. in Computer Science, University of North Carolina, Chapel Hill (UNC)',
            ],
          },
          {
            title: 'Example profile: Product Management',
            items: [
              '**Certifications:** Agile Product Owner, Certified Scrum Master, Certified Scrum Product Owner',
              '**Technical Background:** 8+ years of professional experience in marketing, business strategy, and data analysis.',
              'Currently a Product Manager, specializing in data-driven decision-making and strategic product planning.',
              'Successfully led 9 product launches, customer segmentation initiatives, and market analytics strategies.',
              'Specialized in leading products to market and delivering exceptional customer support and integration results.',
              'Expertise in strategic planning, data analytics, product management, and customer segmentation.',
              '**Education:** B.S. in Marketing & Business Strategy, University of North Carolina, Chapel Hill (UNC)',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'gap-analysis',
    chapterId: 'your-strategy',
    title: 'Perform a Gap Analysis',
    blocks: [
      {
        type: 'questions',
        title: 'Ask yourself:',
        questions: [
          'Which skills are most in demand in your target roles or industries?',
          'What feedback have you received about areas for improvement?',
          'What certifications, training, or degrees would strengthen your candidacy? What industry trends do you need to learn to stay competitive?',
          'Are there specific tools, programming languages, or systems you should be mastering?',
        ],
      },
      {
        type: 'scale',
        title: 'Proficiency Scale',
        levels: [
          { label: '1 Beginner', text: 'No practical experience; basic awareness of the skill.' },
          { label: '2 Novice', text: 'Limited practical experience; requires supervision.' },
          { label: '3 Intermediate', text: 'Comfortable with routine tasks; minimal supervision needed.' },
          { label: '4 Advanced', text: 'Proficient in most scenarios; can mentor others.' },
          { label: '5 Expert', text: 'Comprehensive expertise; recognized authority in the skill.' },
        ],
      },
      {
        type: 'table',
        caption: `**Gaps Matrix:** You can also use an assessment table like the one below and in the [**worksheet**](${GAME_PLAN_WORKSHEET}).`,
        headers: ['Skill/Experience', 'Current Proficiency', 'Target Proficiency', 'Gaps'],
        rowHeaderColumn: 0,
        rows: [
          ['Data Analytics', '3', '5', 'Advanced tools (e.g., SQL, Power BI)'],
          ['Machine Learning', '2', '4', 'Building and deploying models, TensorFlow'],
          ['Leadership', '4', '5', 'Managing large cross-functional teams'],
          ['Programming (Python)', '3', '5', 'Advanced libraries (e.g., Pandas, NumPy)'],
          ['Communication Skills', '4', '5', 'Public speaking and storytelling'],
          ['Cloud Computing', '2', '4', 'Hands-on experience with AWS or Azure'],
          ['Data Visualization', '3', '5', 'Mastering tools like Tableau or Looker'],
          ['Business Strategy', '2', '4', 'Financial modeling, market analysis'],
        ],
      },
      { type: 'heading', text: 'Next Actionable Steps' },
      {
        type: 'callout',
        tone: 'note',
        text: '*If this conference is not meeting the answers to these questions, reassess if it’s the best fit for you.*',
      },
      {
        type: 'list',
        items: [
          'Identify conference events or companies that can help fill these gaps.',
          'Does the conference have companies, workshops, seminars/talks related to these areas?',
          'Find trainings, self-paced or instructor-led, where you can begin to fill the gaps.',
        ],
      },
    ],
  },
  {
    id: 'networking-tools',
    chapterId: 'your-strategy',
    title: 'Networking Tools',
    blocks: [
      { type: 'heading', text: 'Prepare Your Brand and Networking Tools' },
      {
        type: 'paragraph',
        text: 'Depending on your conference, there may be opportunities to meet with companies from a recruiting presence, learning or general networking. You want to be prepared for all of these potential interactions!',
      },
      {
        type: 'cards',
        cards: [
          {
            title: 'LinkedIn',
            items: [
              'Save a screenshot of your LinkedIn profile QR code on your phone.',
              'Set it as your **lock screen** for instant sharing without needing to unlock your phone.',
            ],
          },
          {
            title: 'Resume',
            items: [
              'Keep a few printed copies of your resume in a professional folder or portfolio.',
              'Store a **Google Drive link** to your resume for easy digital sharing with recruiters.',
            ],
          },
          {
            title: 'Portfolio',
            items: [
              'Create an online portfolio link or physical portfolio to show in-person. Include screenshots, diagrams, or summaries of your work.',
              'You can print out samples of code, designs, or solutions in a clean, organized binder for offline showcasing.',
            ],
          },
        ],
      },
      {
        type: 'image',
        src: img('linkedin-qr'),
        alt: 'Teneika’s LinkedIn profile QR code, saved as a phone screenshot for quick sharing',
        caption: 'A LinkedIn QR code saved to your phone, ready to share.',
        size: 'sm',
      },
    ],
  },
  {
    id: 'network-as-an-introvert',
    chapterId: 'your-strategy',
    title: 'How to Network as an Introvert',
    blocks: [
      {
        type: 'paragraph',
        text: 'If you’ve made it this far but you’re an introvert, here’s a strategy for hopping into conversations or initiating them.',
      },
      {
        type: 'paragraph',
        text: 'Scan the room. You’ll see some groups are already in a conversation. One way to approach this is to look for groups that have an “opening” in their group.',
      },
      {
        type: 'image',
        src: img('room-diagram'),
        alt: 'Diagram of groups at a networking event. Closed groups stand in a full circle; open groups leave a gap you can step into.',
        caption: 'Closed groups face each other in a full circle. Open groups leave a gap: that is your way in.',
        size: 'md',
      },
      {
        type: 'questions',
        title: 'Want to reach out but don’t know what to ask in a coffee chat?',
        questions: [
          'What does a day as a [ROLE] look like for you at [COMPANY]?',
          'Are there any skills/experiences that led you to be successful as a [ROLE]?',
          'What do you do to keep growing daily in [ROLE/INDUSTRY]?',
          'What tools do you use daily as a [ROLE]?',
          'What’s next for you in your career?',
          'Is there anyone else you think I should connect with?',
        ],
        footer: `Don’t forget to ask to follow up if you want to continue building the relationship, or if they know of related roles for you at their company. From [my X thread](${COFFEE_CHAT_THREAD}).`,
      },
    ],
  },
  {
    id: 'networking-strategy',
    chapterId: 'your-strategy',
    title: 'Networking Strategy',
    blocks: [
      {
        type: 'list',
        items: [
          'Arrive to career fairs early (before peak hours) to connect with recruiters or exhibitors.',
          'Start with your **Top 10 Companies** and prioritize meaningful conversations.',
          'Use your research to demonstrate genuine interest and expertise.',
          'Match the pressure of the handshake to convey confidence and practice beforehand to get it right.',
          'Maintain appropriate eye contact to appear confident and sincere while being culturally sensitive.',
          'Engage in thoughtful conversations by demonstrating your industry knowledge, listening actively, and encouraging others to share about themselves, their work, goals, or conference experience.',
          'Connect on LinkedIn/email with a personalized note referencing your conversation to make a lasting impression.',
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        text: '**Approach every session and activity with an open mind, even if it seems unrelated to your goals.**',
      },
    ],
  },
  {
    id: 'elevator-spiel',
    chapterId: 'your-strategy',
    title: 'Elevator Spiel',
    blocks: [
      {
        type: 'paragraph',
        text: `After building your profile, create an elevator spiel that you can pitch to your top companies and also naturally include in conversations. You can expand your profile into a 30-60-second elevator spiel by understanding what your unique value proposition is. Here are some questions to help you get your UVP. **You can start creating it in the [worksheet](${GAME_PLAN_WORKSHEET}).**`,
      },
      {
        type: 'questions',
        title: 'Find your unique value proposition',
        questions: [
          'What unique skills or perspectives do you bring to a team or organization?',
          'How do you approach solving problems differently than others?',
          'What do you want others to remember about you after working together?',
          'What measurable impact have you made in your current or past roles?',
          'How do your values influence your approach to work and decision-making?',
        ],
      },
    ],
  },

  // --------------------------------------------------------------- The Teams
  {
    id: 'sponsors-and-corporate-presence',
    chapterId: 'the-teams',
    title: 'Sponsors and Corporate Presence',
    blocks: [
      { type: 'heading', text: 'Research Sponsors, Workshop and Session Presenters' },
      {
        type: 'list',
        items: [
          {
            text: 'Review the **conference website** for:',
            children: [
              'List of sponsors and exhibitors, agenda of workshops, panels, webinars, and keynotes.',
              'Activities such as career fairs, product demos, or networking mixers, and sponsored meal sessions.',
            ],
          },
          '**Note** which sponsors or sessions align with your interests and career goals.',
          'If you are planning to attend any of the events or sessions, your research on the company and/or presenters will allow you to build rapport and initiate conversations that lead to connections.',
        ],
      },
    ],
  },
  {
    id: 'target-companies',
    chapterId: 'the-teams',
    title: 'Target Companies',
    blocks: [
      { type: 'heading', text: 'Build a Target Company List' },
      {
        type: 'list',
        items: [
          'From the list you’ve created, narrow it down to a **Top 25 Companies** list.',
          'Quickly categorize these companies by industry, interest, or relevance to your career goals.',
          {
            text: 'Now narrow it down to a **Top 10 Priority List** using the following criteria:',
            children: [
              'Does the company align with your career path? Are there jobs that align with your career path?',
              'Does the company’s products/services resonate with you?',
              'Are there a vast amount of job opportunities available (based on Glassdoor, LinkedIn, or hiring trends)?',
              'Company culture and employee satisfaction scores.',
            ],
          },
        ],
      },
      {
        type: 'scale',
        title: 'Use a ranking scale (1-10)',
        levels: [
          { label: '1-3', text: 'Low interest, little alignment.' },
          { label: '4-6', text: 'Moderate interest, potential alignment.' },
          { label: '7-10', text: 'High interest, strong alignment, immediate focus.' },
        ],
      },
      {
        type: 'paragraph',
        text: 'You can also incorporate the ranking scale before narrowing it down to the Top 10 by ranking as you align the company to your interests/career paths.',
      },
      {
        type: 'table',
        caption: `**Target 25:** Full table in the [worksheet](${GAME_PLAN_WORKSHEET}).`,
        headers: ['Rank', 'Company', 'Industry', 'Culture Fit?', 'Has Roles for Me?'],
        rowHeaderColumn: 1,
        rows: [
          ['7', 'Accenture', 'Consulting', 'Yes', 'Yes'],
          ['10', 'Indeed', 'Tech', 'Yes', 'No'],
          ['5', 'Visa', 'FinTech', 'Maybe', 'Yes'],
          ['2', 'Mozilla', 'Tech', 'No', 'Yes'],
          ['8', 'FBI', 'GovTech', 'Yes', 'Yes'],
          ['6', 'AWS', 'Tech', 'Maybe', 'Yes'],
        ],
      },
    ],
  },
  {
    id: 'company-research-template',
    chapterId: 'the-teams',
    eyebrow: 'The Playbook',
    title: 'Sponsor/Company Research Template',
    blocks: [
      {
        type: 'paragraph',
        text: 'Before approaching the booth of any company or any company-sponsored event, it’s good to research each company and gather comprehensive information that shows you are informed about the organization and how your skills and experiences would be aligned. Below is a template **I created and used when I was in college and early career. When attending 50K person conferences, I wanted to really stand out! Reviewing a company’s annual report is key to this insight!**',
      },
      {
        type: 'table',
        caption: `**Target 10:** Full table in the [worksheet](${GAME_PLAN_WORKSHEET}).`,
        headers: [
          'Rank',
          'Company',
          'Industry',
          'Products/Services',
          'Key Financials',
          'Initiatives',
          'Recent News',
          'Opportunities',
        ],
        rowHeaderColumn: 1,
        rows: [
          [
            '1',
            'Google (Alphabet)',
            'Tech',
            'Search, cloud, ads, AI, and hardware',
            `[Revenue: $324B, Profit: $76B (2023)](${ALPHABET_2023_AR})`,
            'Developing AI for Search; scaling Google Cloud’s data products',
            `[LearnLM has been recognized for its potential to make a positive impact on the world.](https://blog.google/technology/ai/google-ai-updates-november-2024/) [Introduced Gemini AI model; focus on cloud growth](${ALPHABET_2023_AR})`,
            'Data Analyst, Data Scientist for Google Cloud; roles in Ads Data',
          ],
          [
            '2',
            'Microsoft',
            'Tech',
            'Cloud computing, software, AI tools',
            `[Revenue: $232B, Profit: $69B (2023)](${MICROSOFT_2023_AR})`,
            'Expanding Azure AI capabilities, integrating AI across Office products',
            `[Announced AI Copilot in Office Suite; OpenAI partnership](${MICROSOFT_2023_AR})`,
            'Data Engineer, Data Scientist, ML Engineer on Azure projects',
          ],
          [
            '3',
            'Tech Innovators Inc.',
            'Tech',
            'Cloud Computing, AI Solutions',
            'Revenue: $5B, Profit: $500M',
            'Implementing machine learning for customer insights',
            'Launched new AI platform in Q3',
            'Hiring Data Analysts for AI projects',
          ],
        ],
      },
    ],
  },
  {
    id: 'how-to-research',
    chapterId: 'the-teams',
    title: 'How to Research',
    blocks: [
      { type: 'heading', text: 'Company Overview' },
      {
        type: 'paragraph',
        text: 'You can find key insight about the company from the **Business, Risk Factors** section of the 10-K (annual) report, including their industry, competitors and offerings. Example: [Microsoft](https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm), [Google](https://abc.xyz/assets/4c/c7/d619b323f5bba689be986d716a61/34ac6dab5f586b2e6e008b99fe683e35.html)',
      },
      { type: 'heading', text: 'Financial Insights' },
      {
        type: 'list',
        items: [
          {
            text: 'You can find key financials like revenue, profit, and other significant financial metrics over time, with a summary write-up in the **Management’s Discussion and Analysis of Financial Condition** section.',
            children: [
              'You can leverage this information to tailor your discussions and align them to your strengths and what you can offer the company.',
            ],
          },
          '**[Career Area] Initiatives:** Review sections like **Business, Quantitative and Qualitative Disclosures about Market Risk, Financial Statements, and Supplementary Data** for insight into distinct career areas you’re interested in.',
        ],
      },
      { type: 'heading', text: 'Recent Developments' },
      {
        type: 'paragraph',
        text: 'Recent News: Search for the latest news articles or press releases to understand current company events, investment areas, and releases. You can find this on the company page and normal searches.',
      },
      { type: 'heading', text: 'Career Opportunities' },
      {
        type: 'paragraph',
        text: 'Based on what you’ve researched, align your skills, direct or transferable, to current market offerings and opportunities on the Careers sites. There may be unlisted opportunities, which is why it’s good to understand your background and expertise at a deeper level to engage in varying conversations and highlight where you’d be able to add value to a team, department or company.',
      },
    ],
  },
  {
    id: 'researching-events',
    chapterId: 'the-teams',
    title: 'Researching Events, Sessions, and Workshops',
    blocks: [
      {
        type: 'paragraph',
        text: 'There will be a lot of workshops/sessions/talks to attend. The hardest part will be figuring out which sessions to attend vs which you want to attend and trying to manage concurrent sessions. **Target events and sessions based on:**',
      },
      {
        type: 'list',
        items: [
          '**Your priority companies:** Recruiter Q&As, product demos, or sponsored sessions.',
          '**Upskilling opportunities:** Workshops on emerging tools, certifications, or new methodologies.',
          '**Networking opportunities:** Events with companies, key speakers or industry leaders.',
        ],
      },
      {
        type: 'scale',
        title: 'One approach to figuring out which session to attend is rating sessions from 1-5 based on:',
        levels: [
          { label: 'Relevance', text: 'Relevance to career goals.' },
          { label: 'People', text: 'Opportunity to meet key individuals/speakers.' },
          { label: 'Learning', text: 'Potential for learning new skills or capabilities.' },
        ],
      },
      {
        type: 'paragraph',
        text: 'Once you rank, re-prioritize sessions that align with your career goals **and skill/experience gaps!**',
      },
      { type: 'heading', text: 'Don’t forget that there could be local events/mixers/sessions in the host city!' },
      {
        type: 'list',
        items: [
          {
            text: 'Research parallel events occurring in the city that may be relevant to your career goals, this could be:',
            children: [
              'Industry meetups on platforms like Meetup or Eventbrite.',
              'Happy hours, pitch nights, or startup showcases.',
              'Recruiter-led dinners or informal gatherings (often shared via LinkedIn).',
            ],
          },
          'Add these tech-related events to your list, as either optional or priority if they are highly relevant.',
        ],
      },
      {
        type: 'image',
        src: img('local-events'),
        alt: 'Teneika and a friend taking a selfie in front of the White House during a conference trip',
        size: 'sm',
      },
    ],
  },

  // --------------------------------------------------------------- Game Time!
  {
    id: 'running-plays',
    chapterId: 'game-time',
    title: 'Running Plays',
    blocks: [
      {
        type: 'paragraph',
        text: 'Now that you’ve done all your research and have created your pitch, profile and priority companies and sessions, it’s time to put your plan into play.',
      },
      { type: 'heading', text: 'Optimizing Your Daily Schedule' },
      {
        type: 'list',
        items: [
          {
            text: 'Once you’ve prioritized your events, sessions and workshops, each day plan your day to include:',
            children: [
              '**Keynotes:** These give you inspiration and networking opportunities!',
              '**High Priority Company Booths:** If you hit the career fair in the **first 2 hours, you may be less likely to be waiting in lines**. The other block is around the **12pm - 2pm range. Everyone’s getting lunch** and it leaves more time for you to dive into deeper conversations with company reps.',
              '**Relevant talks, workshops or events** (including local events), especially skills-based sessions (e.g., analytics, AI/ML, or leadership development).',
            ],
          },
          '**Map out the exhibit floor to visit your Top 10 Companies early.**',
          'Schedule time for impromptu conversations with other companies that catch your eye. Approach recruiters or company reps with tailored insights from your research.',
          {
            text: 'Check your event schedule each morning to confirm:',
            children: ['Session times and locations.', 'Gaps where you can network, recharge, or explore exhibitor booths.'],
          },
          'Allow extra time to navigate conference venues, **arrive early to secure good seats** and adjust for unforeseen delays. Make sure you allocate time for networking with peers and casual meetups.',
          'To keep track of your schedule use Calendar apps where possible: add the event/session with alerts.',
        ],
      },
      {
        type: 'image',
        src: img('career-fair-booth'),
        alt: 'Teneika at a Booz Allen Hamilton career fair booth holding an #ILoveEngineering sign',
        size: 'md',
      },
      { type: 'heading', text: 'Be Flexible' },
      {
        type: 'list',
        items: [
          {
            text: 'If a session or event is full, **plan your backup with** an equally valuable session or hit the conference floor to other events like:',
            children: [
              '**Photo booths:** Networking opportunities often arise while waiting in line.',
              '**Headshot stations:** Casual chats here can lead to meaningful connections.',
              '**Casual lounges:** These areas are great for serendipitous conversations.',
            ],
          },
          {
            text: 'Network with attendees from the missed session to gain insights secondhand.',
            children: [
              '**If you haven’t met with all 10 target companies, use the extra time to connect at the booths and finish your list early.**',
              'Start to connect with people and companies outside of your target list.',
              'Engage with people ***outside your industry or immediate career goals.*** You might uncover unexpected insights or opportunities.',
            ],
          },
        ],
      },
      {
        type: 'image',
        src: img('be-flexible'),
        alt: 'Teneika smiling and waving while holding an “I am Gen AI” sign at the Data + AI Summit photo booth',
        size: 'sm',
      },
      { type: 'heading', text: 'Maximize Each Interaction' },
      {
        type: 'list',
        items: [
          'Ask targeted questions (e.g., “What skills are critical for success in your team?”).',
          'Share your concise unique value proposition and tailor it based on your research.',
          'Connect on LinkedIn immediately after a conversation.',
        ],
      },
      { type: 'heading', text: 'Document Your Progress' },
      {
        type: 'paragraph',
        text: 'Use tools like Notes, Google Docs or Keep to have a running list of:',
      },
      {
        type: 'list',
        items: [
          'People you’ve met and their contact details, especially emails!!!',
          'Insights gained from sessions. You can use this to create content and leverage it in connections with people after the conference.',
          '**Maximize your time by recording brief audio notes on your phone after networking sessions to capture details while they’re fresh.**',
          `Follow-up actions (e.g., thank-you emails or LinkedIn messages). Add notes by the person’s name with key facts like their specific career area, hiring teams, distinct skills, etc. This will help you tailor messaging. I posted an [X thread](${OUTREACH_THREAD}) with an example of a cold outreach template on LinkedIn.`,
        ],
      },
      {
        type: 'image',
        src: img('outreach-thread'),
        alt: 'Teneika’s X post with a cold outreach template: greeting, who you are and the role you want, three skill sentences, and your ask',
        caption: 'The cold outreach template from the X thread.',
        size: 'md',
      },
      {
        type: 'template',
        title: 'Since you’ve already met, personalize it (bonus if you add something from your conversation):',
        text: 'Hi [Name], It was great meeting you at [Conference]! I’m excited about the [Role/Interest Areas] at [Company Name] and would love to bring my [X years of experience] in [industry] to the team. Let’s connect to discuss how I can contribute!',
      },
      { type: 'heading', text: 'After-Parties and Social Mixers' },
      {
        type: 'list',
        items: [
          '**With any of the after parties, ARRIVE EARLY** to guarantee entry, capacity is limited!',
          'Make sure you RSVP for events 60-90 days out if possible. These are usually less formal spaces, and provide ample opportunities for networking. Review How to Network as an Introvert for some techniques, strategies and elevator pitches.',
          'Coordinate attendance with colleagues or peers if going as a group.',
          'Follow event hashtags on LinkedIn or Twitter for real-time updates.',
          'Join conference-specific Slack, Discord, etc., channels or community forums to stay connected.',
        ],
      },
    ],
  },
  {
    id: 'time-outs',
    chapterId: 'game-time',
    title: 'Time Outs',
    blocks: [
      { type: 'heading', text: 'Stay Energized' },
      {
        type: 'list',
        items: [
          'Carry snacks (e.g., granola bars, nuts) in case conference-provided food runs out or doesn’t suit your needs. Bring a refillable water bottle to stay hydrated throughout the day.',
          '**Make sure you are properly resting and taking breaks. You will probably get more steps in a day than you do in a week with all the activities.**',
        ],
      },
      { type: 'heading', text: 'Backup Plans for Technology Issues' },
      {
        type: 'list',
        items: [
          'Portable charger for phones or tablets, extra charger for laptop!',
          'Print out copies of your resume, portfolio, and pick up a paper session agenda.',
        ],
      },
    ],
  },
  {
    id: 'results',
    chapterId: 'game-time',
    title: 'Results',
    blocks: [
      {
        type: 'paragraph',
        text: 'Of course everyone’s results may vary. I’m sharing these tips from the basis of what I have done/seen be effective for me, mentees, groups who I’ve collaborated with on pre-conference prep and companies recruiting at conferences. I followed this structure heavily in my junior and senior years of college and it proved to be successful.',
      },
      {
        type: 'image',
        src: img('results'),
        alt: 'Screenshot of Teneika’s inbox from college showing interview invitations and offer letters from several companies',
        size: 'lg',
      },
      {
        type: 'paragraph',
        text: 'After the conference, the results could also be dependent upon follow ups, continuous learning and conversations you’re having post conference, whether it’s with recruiters, hiring managers or employees. They can offer referrals!',
      },
    ],
  },
  {
    id: 'off-season',
    chapterId: 'game-time',
    title: 'Off Season',
    blocks: [
      {
        type: 'list',
        items: [
          {
            text: '**Nurture Connections**',
            children: [
              'Send personalized follow-ups to people you met.',
              'Share relevant articles, thank them for their time, or propose future meetings.',
            ],
          },
          {
            text: '**Engage in Post-Conference Activities**',
            children: [
              'Sign up for follow-up webinars or online learning sessions hosted by sponsors or speakers.',
              'Attend virtual networking events, such as LinkedIn or Slack community meetups.',
              'Explore additional workshops for certifications or skill-building programs to close skill gaps.',
              'Attend industry gatherings or meetups announced during the conference.',
            ],
          },
          {
            text: '**Leverage Conference Resources**',
            children: [
              'Many conferences provide recorded sessions or additional materials post-event.',
              'Use these to catch up on missed sessions or deepen your learning.',
              'Participate in online discussions in Slack, Discord or forums to connect with other attendees.',
            ],
          },
          {
            text: '**Reflect on Key Takeaways**',
            children: [
              'Update your earlier skills/experience gap analysis with new insights or opportunities.',
              'Adjust your career goals or learning plan based on conference feedback.',
            ],
          },
        ],
      },
    ],
  },
];

export const findGamePlanSection = (id: string | undefined) =>
  id ? gamePlanSections.find((section) => section.id === id) : undefined;

export const gamePlanSectionPath = (id: string) => `${GAME_PLAN_PATH}/${id}`;
