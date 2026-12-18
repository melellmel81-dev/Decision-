import { AutopilotRule, DailyQuote, EBook, TaskItem } from '../types';

export const HERO_DESK_IMAGE = '/src/assets/images/hero_calm_desk_1797208173381.jpg';
export const DEFAULT_AVATAR_IMAGE = '/src/assets/images/avatar_parent_pro_1797208173990.jpg';

export const EBOOKS_LIBRARY: EBook[] = [
  {
    id: 'ocean_flow',
    title: 'Ocean Flow',
    subtitle: 'Staying Above Water on High-Load Days',
    author: 'Eliza Reed, M.S.',
    coverUrl: '/src/assets/images/book_cover_above_water_1797208174079.jpg',
    description:
      'A practical field guide for working parents and busy leaders on eliminating invisible decision taxes, protecting morning brainpower, and dropping perfectionism with zero guilt.',
    chapters: [
      {
        id: 'ch_1_fatigue',
        numberLabel: 'Chapter 1',
        title: 'Why 5:30 PM Feels Like Swimming Through Wet Sand',
        readMinutes: 4,
        keyTakeaway:
          'Your brain does not differentiate between choosing a school snack and approving a quarterly budget—both draw from the same daily decision reserve.',
        paragraphs: [
          'If you have ever stared blankly into an open refrigerator at 6:15 PM, unable to decide whether to boil pasta or heat soup while a child tugs on your sleeve and Slack chimes in your pocket, you are not disorganized. You are experiencing acute decision fatigue.',
          'Research popularized by social psychologist Roy Baumeister and colleagues reveals that executive control—choosing, resisting impulses, and weighing trade-offs—is a finite daily resource. By late afternoon, a working parent has often already made over two hundred micro-decisions: what goes in the lunchbox, which emails deserve immediate replies, how to phrase feedback in a meeting, and whether rain boots are required today.',
          'The secret of people who look effortlessly calm is rarely superhuman willpower. Instead, they ruthlessly automate low-impact choices early so their best judgment remains intact for the moments that actually matter: deep creative work and warm, unhurried presence with the people they love.',
          'Start noticing which daily choices carry high emotional noise but almost zero long-term consequence. Every time you replace an open-ended question ("What should we eat?") with a pre-decided rhythm ("Tuesday is sheet-pan tacos"), you hand yourself back ten minutes of genuine calm.',
        ],
      },
      {
        id: 'ch_2_satisficing',
        numberLabel: 'Chapter 2',
        title: 'The Joyful Science of "Good Enough"',
        readMinutes: 5,
        keyTakeaway:
          'Nobel laureate Herbert Simon coined "satisficing" for a reason: picking the first option that meets your core threshold beats exhaustive optimization 90% of the time.',
        paragraphs: [
          'Modern parenting and career culture whisper a sneaky lie: that good parents and high performers optimize everything. Organic bento art, inbox zero by midnight, hand-researched summer camps, and flawless slide decks.',
          'Psychologist Barry Schwartz documented the split between Maximizers—people who exhaustively compare every option—and Satisficers—people who set clear "good enough" criteria and joyfully pick the first option that fits. Across studies, Satisficers get nearly identical real-world outcomes while reporting dramatically higher happiness and lower regret.',
          'When you order takeout on a chaotic Wednesday instead of cooking from scratch, you are not failing at domestic life. You are trading thirty minutes of kitchen stress for thirty minutes of reading a bedtime story without checking the clock.',
          'Give yourself an explicit permission slip today: high standards belong on your three meaningful anchors. Everywhere else, cheerful adequacy is a scientifically validated superpower.',
        ],
      },
      {
        id: 'ch_3_offloading',
        numberLabel: 'Chapter 3',
        title: 'Close the Open Browser Tabs in Your Mind',
        readMinutes: 4,
        keyTakeaway:
          'The Zeigarnik Effect keeps unfinished mental loops buzzing until your brain trusts an external system to hold them safely.',
        paragraphs: [
          'Why do you remember that you forgot to sign the field trip permission slip right as your head hits the pillow? Cognitive psychologists call it the Zeigarnik Effect: uncompleted tasks create persistent intrusive background tension in working memory.',
          'Interestingly, studies by Masicampo and Baumeister show you do not even have to finish the task to silence the mental alarm. Simply capturing it outside your head alongside a concrete next trigger tells your brain, "We have a plan; you can stop reminding me now."',
          'That is why an unstructured brain dump paired with instant categorization feels like taking off a heavy backpack. Once every stray errand, family logistics note, and work deliverable sits in a trusted hub, your attention returns to the conversation right in front of you.',
        ],
      },
    ],
  },
  {
    id: 'horizon_rise',
    title: 'Horizon Rise',
    subtitle: 'Guilt-Free Rhythms for Work & Home',
    author: 'Anna Lindgren',
    coverUrl: '/src/assets/images/book_cover_reset_1797208173708.jpg',
    description:
      'Playful, evidence-based transition rituals, If-Then autopilot rules, and small-batch systems that bring warmth back into busy weekdays.',
    chapters: [
      {
        id: 'ch_1_ifthen',
        numberLabel: 'Chapter 1',
        title: 'If-Then Autopilot: Peter Gollwitzer’s 3-Second Shortcut',
        readMinutes: 4,
        keyTakeaway:
          'Pre-committing to an "If X happens, Then I immediately do Y" rule triples follow-through while cutting hesitation in half.',
        paragraphs: [
          'Most resolutions fail because they ask a tired future version of you to invent a strategy on the spot. Psychologist Peter Gollwitzer spent decades studying "implementation intentions"—simple If-Then scripts written when your mind is fresh.',
          'For example: "If it is past 5:30 PM and dinner isn’t prepped, then I automatically choose scrambled eggs with toast or our favorite local bowl—no scrolling recipes." Notice how that single sentence dissolves twenty minutes of agonizing negotiation.',
          'Build a library of five gentle If-Then defaults for your messiest friction points: morning clothes, lunch packing, school emails, and evening wind-down. You are not becoming rigid; you are building guardrails that protect your spontaneity.',
        ],
      },
      {
        id: 'ch_2_transitions',
        numberLabel: 'Chapter 2',
        title: 'The 90-Second Doorway Reset',
        readMinutes: 4,
        keyTakeaway:
          'A short sensory boundary between work mode and parent mode prevents emotional spillover and makes evenings feel twice as restorative.',
        paragraphs: [
          'Without a commute or physical threshold, work stress walks straight into the kitchen. You might be physically stirring mac-and-cheese while mentally replaying a tense budget call.',
          'Try a playful ninety-second reset ritual: close your laptop lid deliberately, splash cool water on your wrists or step onto the porch for three slow breaths, and speak one closing phrase out loud—"Work is parked until tomorrow at eight."',
          'Children do not need a perfected evening schedule. They flourish around a warm, grounded adult who genuinely arrived in the room.',
        ],
      },
    ],
  },
];

export const CURATED_QUOTES: DailyQuote[] = [
  {
    id: 'q_1',
    quoteText: 'You don’t need more willpower—you need fewer tiny decisions stealing your joy before dinner.',
    author: 'Buoyant Daily Uplift',
    theme: 'Decision Relief',
    encouragement: 'Let autopilot carry the small stuff today so your energy stays bright for what you love.',
  },
  {
    id: 'q_2',
    quoteText: 'Good enough today beats a burned-out perfectionist tomorrow—every single time.',
    author: 'Buoyant Daily Uplift',
    theme: 'Guilt-Free Parenting',
    encouragement: 'Your kids remember your warmth and laughter, not whether the snacks came in color-coded containers.',
  },
  {
    id: 'q_3',
    quoteText: 'The key is not to prioritize what’s on your schedule, but to schedule your priorities.',
    author: 'Stephen R. Covey',
    theme: 'Rule of 3 Focus',
    encouragement: 'Pick three meaningful anchors today and give everything else permission to wait or vanish.',
  },
  {
    id: 'q_4',
    quoteText: 'Almost everything will work again if you unplug it for a few minutes, including you.',
    author: 'Anne Lamott',
    theme: 'Restorative Pauses',
    encouragement: 'Take five guilt-free minutes to breathe before switching hats from work to home.',
  },
  {
    id: 'q_5',
    quoteText: 'Simplicity is about subtracting the obvious and adding the meaningful.',
    author: 'John Maeda',
    theme: 'Cognitive Clarity',
    encouragement: 'One dropped low-value chore opens up an entire pocket of calm.',
  },
];

export const STARTER_TASKS: Omit<TaskItem, 'ownerId'>[] = [
  {
    id: 'starter_1',
    title: 'Finalize Q4 team roadmap summary (top 3 bullets only)',
    domain: 'work',
    method: 'do-first',
    kind: 'task',
    status: 'active',
    isTopThree: true,
    estimatedMinutes: 25,
    aiReasoning: 'High-leverage work anchor—knock this out while morning focus is sharpest.',
    createdAtMs: Date.now() - 3600000,
  },
  {
    id: 'starter_2',
    title: 'Confirm Friday pediatrician checkup time & add to shared calendar',
    domain: 'family',
    method: 'two-minute',
    kind: 'task',
    status: 'active',
    isTopThree: true,
    estimatedMinutes: 3,
    aiReasoning: '2-Minute Rule: quick win that closes a noisy mental loop right away.',
    createdAtMs: Date.now() - 3000000,
  },
  {
    id: 'starter_3',
    title: 'What should we make for dinner tonight after soccer practice?',
    domain: 'family',
    method: 'autopilot',
    kind: 'decision',
    status: 'autopiloted',
    isTopThree: false,
    estimatedMinutes: 15,
    aiReasoning: 'Decision Fatigue shield: resolved via Satisficing so you save 20 mins of 5pm brainpower.',
    autopilotChoice: '15-min crispy quesadillas + sliced apples & carrots (zero recipe hunting!)',
    createdAtMs: Date.now() - 2400000,
  },
  {
    id: 'starter_4',
    title: '10-minute afternoon walk outside without phone notifications',
    domain: 'self',
    method: 'do-first',
    kind: 'task',
    status: 'active',
    isTopThree: true,
    estimatedMinutes: 10,
    aiReasoning: 'Micro-recovery resets prefrontal attention before the evening family shift.',
    createdAtMs: Date.now() - 1800000,
  },
  {
    id: 'starter_5',
    title: 'Color-code garage storage bins before the weekend',
    domain: 'family',
    method: 'drop-guilt-free',
    kind: 'task',
    status: 'released',
    isTopThree: false,
    estimatedMinutes: 45,
    aiReasoning: 'Released guilt-free! Zero impact on family joy this week—save energy for playtime.',
    createdAtMs: Date.now() - 1200000,
  },
];

export const STARTER_RULES: Omit<AutopilotRule, 'ownerId'>[] = [
  {
    id: 'rule_1',
    triggerCondition: 'It is past 5:30 PM and dinner is not started',
    defaultDecision: 'Default to 15-min sheet-pan tacos, breakfast-for-dinner, or neighborhood takeout—zero guilt',
    category: 'meals',
    enabled: true,
    timesSavedCount: 9,
  },
  {
    id: 'rule_2',
    triggerCondition: 'Morning school-run clothes debate takes > 60 seconds',
    defaultDecision: 'Kids pick between 2 pre-set outfits laid out Sunday night; comfy layers win',
    category: 'kids',
    enabled: true,
    timesSavedCount: 14,
  },
  {
    id: 'rule_3',
    triggerCondition: 'An internal meeting has no clear agenda 2 hours prior',
    defaultDecision: 'Ask kindly to convert to a 3-bullet async update and reclaim 30 minutes',
    category: 'work',
    enabled: true,
    timesSavedCount: 6,
  },
  {
    id: 'rule_4',
    triggerCondition: 'Feeling overwhelmed at 8:30 PM with dishes still in the sink',
    defaultDecision: 'Load only the dishwasher, wipe the counter once, leave the rest until morning coffee',
    category: 'evening',
    enabled: true,
    timesSavedCount: 11,
  },
];
