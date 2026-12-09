export const TEACHER_PIN = '1225';

export const STATION_ORDER = ['mexico', 'japan', 'australia', 'norway', 'ethiopia'];

export const TEAMS = {
  red: {
    id: 'red',
    name: 'Red Elves',
    shortName: 'Red',
    emoji: '🧣',
    color: '#C82D3E',
    darkColor: '#8F1B28',
    softBg: '#FDECEF',
    border: '#F3B6BE',
    activeBorder: '#E48490',
    glow: 'rgba(200, 45, 62, 0.22)',
    elfName: 'Holly',
    route: ['mexico', 'japan', 'australia', 'norway', 'ethiopia']
  },
  green: {
    id: 'green',
    name: 'Green Elves',
    shortName: 'Green',
    emoji: '🌲',
    color: '#1E6B45',
    darkColor: '#12462C',
    softBg: '#EAF6EE',
    border: '#A9DFBE',
    activeBorder: '#68B98E',
    glow: 'rgba(30, 107, 69, 0.22)',
    elfName: 'Pine',
    route: ['japan', 'ethiopia', 'norway', 'mexico', 'australia']
  },
  gold: {
    id: 'gold',
    name: 'Gold Elves',
    shortName: 'Gold',
    emoji: '⭐',
    color: '#B87D0E',
    darkColor: '#845706',
    softBg: '#FFF6DE',
    border: '#F2D27A',
    activeBorder: '#DFB144',
    glow: 'rgba(184, 125, 14, 0.24)',
    elfName: 'Sparkle',
    route: ['australia', 'mexico', 'ethiopia', 'japan', 'norway']
  },
  blue: {
    id: 'blue',
    name: 'Blue Elves',
    shortName: 'Blue',
    emoji: '❄️',
    color: '#1E5FA8',
    darkColor: '#123E72',
    softBg: '#EAF3FD',
    border: '#AFCFF4',
    activeBorder: '#72A7E5',
    glow: 'rgba(30, 95, 168, 0.22)',
    elfName: 'Frost',
    route: ['norway', 'australia', 'japan', 'ethiopia', 'mexico']
  }
};

export const TEAM_LIST = [TEAMS.red, TEAMS.green, TEAMS.gold, TEAMS.blue];

export const STATIONS = {
  demo: {
    id: 'demo',
    isDemo: true,
    country: 'Korea',
    title: 'Christmas Lights & Cake',
    subtitle: 'Practice Demo Station (4-Minute Walkthrough)',
    elfName: 'Koko',
    elfBadge: 'Koko the Cake Elf',
    elfTagline: 'Hi! I am Koko from Korea!',
    elfAccent: '#163D2B',
    videoUrl: null,
    hallwayLocation: 'Classroom Front Board',
    clueText: 'Front Board: Look next to TV!',
    clipTitle: 'Christmas in Korea',
    sentences: [
      'In Korea, bright winter lights shine on tall trees.',
      'Families and friends share a sweet Christmas cake together.',
      'Children write warm cards to make a kind wish.'
    ],
    vocab: [
      {
        word: 'lights',
        icon: '✨',
        definition: 'Bright lamps shining at night.',
        ko: '조명 / 불빛'
      },
      {
        word: 'cake',
        icon: '🎂',
        definition: 'Sweet dessert for happy parties.',
        ko: '케이크'
      },
      {
        word: 'wish',
        icon: '🌟',
        definition: 'Kind hope for someone special.',
        ko: '소원'
      }
    ],
    questions: [
      {
        id: 'demo-q1',
        prompt: 'What sweet food do families share in Korea?',
        options: ['Spicy soup', 'Christmas cake', 'Salty pizza'],
        answerIndex: 1
      },
      {
        id: 'demo-q2',
        prompt: 'Why do children write warm holiday cards?',
        options: [
          'To make a kind wish',
          'To buy a surfboard',
          'To hide an almond'
        ],
        answerIndex: 0
      }
    ],
    propsPrompt: 'Pose with the mini paper tree!',
    sentenceStarters: [
      'In Korea, people...',
      'At Christmas, families...',
      'In Korea, we saw...'
    ],
    hashtags: ['#KoreaLights', '#ChristmasCake', '#HolidayWish']
  },

  mexico: {
    id: 'mexico',
    isDemo: false,
    country: 'Mexico',
    title: 'Las Posadas',
    subtitle: 'Christmas Party & Star Piñata',
    elfName: 'Mateo',
    elfBadge: 'Mateo the Piñata Elf',
    elfTagline: 'Hi! I am Mateo from Mexico!',
    elfAccent: '#CE1126',
    videoUrl: null,
    hallwayLocation: '2nd Floor East Hallway (near Music Room)',
    clueText: '2F East: Look near Music Room!',
    clipTitle: 'Christmas in Mexico',
    sentences: [
      'In Mexico, families have a fun Christmas party.',
      'Children hit a colorful star piñata.',
      'Sweet candy and toys fall out!',
      'This brings good luck for the new year.'
    ],
    vocab: [
      {
        word: 'piñata',
        icon: '🪅',
        definition: 'paper star with candy inside',
        ko: '사탕이 든 별 모양 종이 인형'
      },
      {
        word: 'fall out',
        icon: '🍬',
        definition: 'drop from inside',
        ko: '밖으로 떨어지다'
      },
      {
        word: 'good luck',
        icon: '🍀',
        definition: 'good things happening to you',
        ko: '행운'
      }
    ],
    questions: [
      {
        id: 'mexico-q1',
        type: 'multi',
        prompt: 'What falls out of the piñata?',
        options: ['Stars', 'Candy', 'Tacos', 'Toys', 'Santa'],
        correctIndices: [1, 3]
      },
      {
        id: 'mexico-q2',
        prompt: 'Why do children break the piñata?',
        options: [
          'To be a star',
          'To win a prize',
          'To open Christmas gifts',
          'To bring good luck'
        ],
        answerIndex: 3
      }
    ],
    propsPrompt: 'Pose with the star piñata and party props!',
    sentenceStarters: [
      'In Mexico, people...',
      'At Christmas, families...',
      'In Mexico, we saw...'
    ],
    hashtags: ['#LasPosadas', '#PinataElf', '#StarPinata']
  },

  japan: {
    id: 'japan',
    isDemo: false,
    country: 'Japan',
    title: 'Lights & KFC',
    subtitle: 'Christmas Lights & KFC Dinner',
    elfName: 'Yuki',
    elfBadge: 'Yuki the KFC Elf',
    elfTagline: 'Hi! I am Yuki from Japan!',
    elfAccent: '#1E3A8A',
    videoUrl: null,
    hallwayLocation: '2nd Floor West Hallway (near Library)',
    clueText: '2F West: Look by Library window!',
    clipTitle: 'Christmas in Japan',
    sentences: [
      'In Japan, people look at pretty Christmas lights.',
      'Families decorate trees and share nice gifts.',
      'For Christmas dinner, many people eat KFC!',
      'They order the chicken early for the party.'
    ],
    vocab: [
      {
        word: 'decorate',
        icon: '🎄',
        definition: 'put pretty things on a tree',
        ko: '장식하다'
      },
      {
        word: 'share',
        icon: '🎁',
        definition: 'give and enjoy together',
        ko: '나누다 / 함께 쓰다'
      },
      {
        word: 'order',
        icon: '🍗',
        definition: 'ask for food before a party',
        ko: '주문하다'
      }
    ],
    questions: [
      {
        id: 'japan-q1',
        prompt: 'What special food do many people eat for Christmas dinner in Japan?',
        options: ["McDonald's", 'Dog food', 'KFC', 'BHC'],
        answerIndex: 2
      },
      {
        id: 'japan-q2',
        prompt: 'What do families do before the Christmas party?',
        options: [
          'Order the chicken early',
          'Bake a big cake',
          'Sing to the chicken',
          'Write holiday cards'
        ],
        answerIndex: 0
      }
    ],
    propsPrompt: 'Pose with the lights and party chicken bucket!',
    sentenceStarters: [
      'In Japan, people...',
      'At Christmas, families...',
      'In Japan, we saw...'
    ],
    hashtags: ['#ChristmasLights', '#JapanKFC', '#KFCElf']
  },

  australia: {
    id: 'australia',
    isDemo: false,
    country: 'Australia',
    title: 'Summer Beach Christmas',
    subtitle: 'Sunny Barbecue & Surfing',
    elfName: 'Leo',
    elfBadge: 'Leo the Surfing Elf',
    elfTagline: 'Hi! I am Leo from Australia!',
    elfAccent: '#0077B6',
    videoUrl: '/videos/Hidden Elves Australia.mp4',
    sentenceTimings: [0, 3.9, 7.1, 10.3],
    hallwayLocation: '1st Floor South Hallway (near Gym)',
    clueText: '1F South: Look by Gym door!',
    clipTitle: 'Christmas in Australia',
    sentences: [
      'In Australia, Christmas is in hot summer weather.',
      'Families have a big barbecue at the beach.',
      'People go surfing and eat cold fruit desserts.',
      'Many people wear Santa hats and swimsuits!'
    ],
    vocab: [
      {
        word: 'barbecue',
        icon: '🍖',
        definition: 'cooking food outside',
        ko: '바비큐 / 야외 구이'
      },
      {
        word: 'surfing',
        icon: '🏄',
        definition: 'riding waves on a board',
        ko: '서핑'
      },
      {
        word: 'swimsuit',
        icon: '🩱',
        definition: 'clothes for swimming',
        ko: '수영복'
      }
    ],
    questions: [
      {
        id: 'australia-q1',
        prompt: 'Where do families have their Christmas barbecue?',
        options: ['Under the ocean', 'In the park', 'At the beach', 'At home'],
        answerIndex: 2
      },
      {
        id: 'australia-q2',
        prompt: 'What do many people wear with their Santa hats?',
        options: ['Red sweaters', 'Swimsuits', 'Banana shoes', 'Party costumes'],
        answerIndex: 1
      }
    ],
    propsPrompt: 'Pose with sunglasses or the surfboard!',
    sentenceStarters: [
      'In Australia, people...',
      'At Christmas, families...',
      'In Australia, we saw...'
    ],
    hashtags: ['#BeachChristmas', '#SurfingElf', '#BeachBBQ']
  },

  norway: {
    id: 'norway',
    isDemo: false,
    country: 'Norway',
    title: 'Hiding Brooms',
    subtitle: 'Hiding Brooms from Christmas Witches',
    elfName: 'Freja',
    elfBadge: 'Freja the Broom Elf',
    elfTagline: 'Hi! I am Freja from Norway!',
    elfAccent: '#BA0C2F',
    videoUrl: null,
    hallwayLocation: '3rd Floor North Hallway (near Art Room)',
    clueText: '3F North: Look near Art Room!',
    clipTitle: 'Christmas in Norway',
    sentences: [
      'In Norway, families hide their brooms on Christmas Eve.',
      'People say witches come out at night.',
      'The witches want to steal brooms and fly!',
      'Hiding the brooms keeps every home safe.'
    ],
    vocab: [
      {
        word: 'hide',
        icon: '🙈',
        definition: 'put where nobody can find it',
        ko: '숨기다'
      },
      {
        word: 'broom',
        icon: '🧹',
        definition: 'brush to sweep the floor',
        ko: '빗자루'
      },
      {
        word: 'witch',
        icon: '🧙‍♀️',
        definition: 'character who flies on a broom',
        ko: '마녀'
      }
    ],
    questions: [
      {
        id: 'norway-q1',
        prompt: 'What do families hide inside their homes on Christmas Eve?',
        options: ['Their brooms', 'Their teachers', 'Christmas gifts', 'Party snacks'],
        answerIndex: 0
      },
      {
        id: 'norway-q2',
        prompt: 'Why do families hide them?',
        options: [
          'So children cannot find them',
          'So witches cannot steal them',
          'To keep the house clean',
          'Because brooms are scary'
        ],
        answerIndex: 1
      }
    ],
    propsPrompt: 'Pose with the mini broom and snow props!',
    sentenceStarters: [
      'In Norway, people...',
      'At Christmas, families...',
      'In Norway, we saw...'
    ],
    hashtags: ['#HidingBrooms', '#BroomElf', '#NorwayChristmas']
  },

  ethiopia: {
    id: 'ethiopia',
    isDemo: false,
    country: 'Ethiopia',
    title: 'Genna Celebration',
    subtitle: 'White Clothes, Drums & Hockey',
    elfName: 'Zuri',
    elfBadge: 'Zuri the Drum Elf',
    elfTagline: 'Hi! I am Zuri from Ethiopia!',
    elfAccent: '#078930',
    videoUrl: null,
    hallwayLocation: '3rd Floor South Hallway (near Science Room)',
    clueText: '3F South: Look near Science Room!',
    clipTitle: 'Christmas in Ethiopia',
    sentences: [
      'In Ethiopia, people celebrate Christmas on January seventh.',
      'Everyone wears bright white clothes to church.',
      'People carry candles and sing with drums.',
      'After church, people play a fun game like hockey!'
    ],
    vocab: [
      {
        word: 'celebrate',
        icon: '🎉',
        definition: 'have a fun party for a special day',
        ko: '축하하다 / 기념하다'
      },
      {
        word: 'drum',
        icon: '🥁',
        definition: 'a round musical instrument you hit',
        ko: '북 / 드럼'
      },
      {
        word: 'hockey',
        icon: '🏑',
        definition: 'a sport played with sticks and a ball',
        ko: '하키'
      }
    ],
    questions: [
      {
        id: 'ethiopia-q1',
        prompt: 'What color clothes do people wear for Christmas in Ethiopia?',
        options: ['Bright white', 'Dark green', 'Chicken suits', 'Sky blue'],
        answerIndex: 0
      },
      {
        id: 'ethiopia-q2',
        prompt: 'What fun game do people play after church?',
        options: ['Basketball', 'Minecraft', 'Table tennis', 'Hockey'],
        answerIndex: 3
      }
    ],
    propsPrompt: 'Pose with the mini drum and white scarf!',
    sentenceStarters: [
      'In Ethiopia, people...',
      'At Christmas, families...',
      'In Ethiopia, we saw...'
    ],
    hashtags: ['#GennaCelebration', '#DrumElf', '#EthiopiaChristmas']
  }
};

export function isQuestionAnswerCorrect(question, selectedValue) {
  if (!question) return false;
  if (question.type === 'multi') {
    const expected = [...new Set(question.correctIndices || [])].sort((a, b) => a - b);
    if (!Array.isArray(selectedValue)) return false;
    const actual = [...new Set(selectedValue)].sort((a, b) => a - b);
    return (
      actual.length === expected.length &&
      actual.every((val, idx) => val === expected[idx])
    );
  }
  const expectedIndex = question.answerIndex ?? question.correctIndex;
  return selectedValue === expectedIndex;
}

export function formatHashtag(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/^#+/, '');
  if (!cleaned) return '';
  return `#${cleaned.slice(0, 40)}`;
}

export function isValidStationId(stationId) {
  return Boolean(stationId && Object.prototype.hasOwnProperty.call(STATIONS, stationId));
}

export function getTeamRoute(teamId) {
  return TEAMS[teamId]?.route || STATION_ORDER;
}

export function canTeamAccessStation(teamId, stationId, teamProgress = {}) {
  if (stationId === 'demo') {
    return { allowed: true, reason: 'tutorial', stepNumber: 0 };
  }
  const route = getTeamRoute(teamId);
  const stepIndex = route.indexOf(stationId);
  if (stepIndex === -1) {
    return { allowed: false, reason: 'invalid', expectedStationId: route[0], expectedStepNumber: 1 };
  }

  const currentIdx = route.findIndex((id) => teamProgress[id]?.status !== 'completed');
  if (teamProgress[stationId]?.status === 'completed') {
    return { allowed: true, reason: 'completed', stepNumber: stepIndex + 1 };
  }
  if (currentIdx >= 0 && route[currentIdx] === stationId) {
    return { allowed: true, reason: 'current', stepNumber: currentIdx + 1 };
  }
  return {
    allowed: false,
    reason: 'out_of_order',
    expectedStationId: currentIdx >= 0 ? route[currentIdx] : null,
    expectedStepNumber: currentIdx >= 0 ? currentIdx + 1 : route.length
  };
}

export function getNextStationForTeam(teamId, currentStationId, teamProgress = {}) {
  const route = getTeamRoute(teamId);
  if (currentStationId === 'demo') {
    const firstId = route[0];
    return {
      isComplete: false,
      isFromDemo: true,
      station: STATIONS[firstId],
      stepNumber: 1,
      totalSteps: route.length
    };
  }

  const currentIdx = route.indexOf(currentStationId);

  // Check next station sequentially along the staggered route first
  if (currentIdx >= 0 && currentIdx + 1 < route.length) {
    const nextId = route[currentIdx + 1];
    if (teamProgress[nextId]?.status !== 'completed') {
      return {
        isComplete: false,
        station: STATIONS[nextId],
        stepNumber: currentIdx + 2,
        totalSteps: route.length
      };
    }
  }

  // Fallback: any remaining uncompleted station on the team's route
  const remainingIdx = route.findIndex(
    (id) => id !== currentStationId && teamProgress[id]?.status !== 'completed'
  );
  if (remainingIdx >= 0) {
    return {
      isComplete: false,
      station: STATIONS[route[remainingIdx]],
      stepNumber: remainingIdx + 1,
      totalSteps: route.length
    };
  }

  return {
    isComplete: true,
    station: null,
    stepNumber: route.length,
    totalSteps: route.length,
    clueText: `Return to the Homeroom Classroom — You found all ${route.length} Hidden Elves!`
  };
}

export const SAMPLE_CLASSROOM_RECORDS = {
  progress: {
    red: {
      mexico: { status: 'completed', attempts: 1, quizPassed: true, cooldownUntil: 0 },
      japan: { status: 'completed', attempts: 2, quizPassed: true, cooldownUntil: 0 },
      australia: { status: 'in_progress', attempts: 1, quizPassed: false, cooldownUntil: 0 },
      norway: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 },
      ethiopia: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 }
    },
    green: {
      japan: { status: 'completed', attempts: 1, quizPassed: true, cooldownUntil: 0 },
      ethiopia: { status: 'completed', attempts: 1, quizPassed: true, cooldownUntil: 0 },
      norway: { status: 'in_progress', attempts: 2, quizPassed: false, cooldownUntil: 0 },
      mexico: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 },
      australia: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 }
    },
    gold: {
      australia: { status: 'completed', attempts: 1, quizPassed: true, cooldownUntil: 0 },
      mexico: { status: 'completed', attempts: 1, quizPassed: true, cooldownUntil: 0 },
      ethiopia: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 },
      japan: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 },
      norway: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 }
    },
    blue: {
      norway: { status: 'completed', attempts: 2, quizPassed: true, cooldownUntil: 0 },
      australia: { status: 'completed', attempts: 3, quizPassed: true, cooldownUntil: 0 },
      japan: { status: 'in_progress', attempts: 0, quizPassed: false, cooldownUntil: 0 },
      ethiopia: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 },
      mexico: { status: 'not_started', attempts: 0, quizPassed: false, cooldownUntil: 0 }
    }
  },
  postcards: [
    {
      id: 'sample-green-ethiopia',
      teamId: 'green',
      stationId: 'ethiopia',
      caption: 'In Ethiopia, people wear bright white clothes and play hockey after church!',
      hashtag: '#GennaCelebration',
      minutesAgo: 1
    },
    {
      id: 'sample-blue-mexico',
      teamId: 'blue',
      stationId: 'mexico',
      caption: 'In Mexico, children hit a star piñata and candy falls out!',
      hashtag: '#LasPosadas',
      minutesAgo: 2
    },
    {
      id: 'sample-gold-norway',
      teamId: 'gold',
      stationId: 'norway',
      caption: 'In Norway, families hide their brooms so witches cannot fly!',
      hashtag: '#HidingBrooms',
      minutesAgo: 5
    },
    {
      id: 'sample-red-japan',
      teamId: 'red',
      stationId: 'japan',
      caption: 'In Japan, people see pretty Christmas lights and eat KFC!',
      hashtag: '#JapanKFC',
      minutesAgo: 8
    },
    {
      id: 'sample-green-australia',
      teamId: 'green',
      stationId: 'australia',
      caption: 'In Australia, families wear swimsuits and surf at the beach!',
      hashtag: '#BeachChristmas',
      minutesAgo: 11
    },
    {
      id: 'sample-blue-norway',
      teamId: 'blue',
      stationId: 'norway',
      caption: 'In Norway, hiding brooms keeps every home safe from witches.',
      hashtag: '#SnowElf',
      minutesAgo: 14
    },
    {
      id: 'sample-gold-australia',
      teamId: 'gold',
      stationId: 'australia',
      caption: 'At Christmas, families have a big barbecue at the beach!',
      hashtag: '#SurfingSanta',
      minutesAgo: 17
    },
    {
      id: 'sample-red-mexico',
      teamId: 'red',
      stationId: 'mexico',
      caption: 'In Mexico, breaking a piñata brings good luck for the new year!',
      hashtag: '#StarPinata',
      minutesAgo: 20
    },
    {
      id: 'sample-green-japan',
      teamId: 'green',
      stationId: 'japan',
      caption: 'In Japan, families decorate trees and order KFC chicken early!',
      hashtag: '#ChristmasLights',
      minutesAgo: 23
    }
  ]
};

/* ------------------------------------------------------------------
 * Editable Station Content (Teacher "Station Content Editor")
 * STATIONS above holds the built-in defaults. Teacher edits are stored in
 * the shared sync state (`stationContent`) and applied onto STATIONS in
 * place, so every student view reads live content.
 * ------------------------------------------------------------------ */
export const DEFAULT_STATION_CONTENT = (() => {
  const out = {};
  for (const sid of STATION_ORDER) {
    const st = STATIONS[sid];
    out[sid] = JSON.parse(
      JSON.stringify({
        videoUrl: st.videoUrl || null,
        sentenceTimings: Array.isArray(st.sentenceTimings) ? st.sentenceTimings : null,
        audioUrl: '',
        sentences: st.sentences,
        vocab: st.vocab,
        questions: st.questions,
        propsPrompt: st.propsPrompt,
        sentenceStarters: st.sentenceStarters,
        hashtags: st.hashtags
      })
    );
  }
  return out;
})();

export function getDefaultStationContent(stationId) {
  const base = DEFAULT_STATION_CONTENT[stationId];
  return base ? JSON.parse(JSON.stringify(base)) : null;
}

function cleanText(value, maxLen, fallback) {
  const text = typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
  return text || fallback;
}

export function cleanMediaUrl(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().slice(0, 500);
  if (!text || text.includes('..')) return null;
  if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(text)) {
    return null;
  }
  if (
    /^https?:\/\/\S+$/i.test(text) ||
    /^\/(uploads|videos|audio|media)\/[\w.\-% ]+$/i.test(text)
  ) {
    return text;
  }
  return null;
}

/**
 * Validates and normalizes teacher-edited content for one station.
 * Shape (sentence/word/question counts) always follows the built-in defaults.
 */
export function sanitizeStationContent(stationId, raw) {
  const base = DEFAULT_STATION_CONTENT[stationId];
  if (!base || !raw || typeof raw !== 'object') return null;

  const sentences = base.sentences.map((fallback, i) =>
    cleanText(raw.sentences?.[i], 200, fallback)
  );

  const vocab = base.vocab.map((fallback, i) => {
    const r = raw.vocab?.[i] || {};
    return {
      word: cleanText(r.word, 40, fallback.word),
      icon: fallback.icon,
      definition: cleanText(r.definition, 120, fallback.definition),
      ko: typeof r.ko === 'string' ? r.ko.trim().slice(0, 60) : fallback.ko || ''
    };
  });

  const questions = base.questions.map((fallback, qIdx) => {
    const r = raw.questions?.[qIdx] || {};
    const options = fallback.options.map((fallbackOpt, optIdx) =>
      cleanText(r.options?.[optIdx], 100, fallbackOpt)
    );
    const q = {
      id: fallback.id,
      prompt: cleanText(r.prompt, 200, fallback.prompt),
      options
    };
    if (fallback.type === 'multi') {
      q.type = 'multi';
      const picked = Array.isArray(r.correctIndices)
        ? [...new Set(r.correctIndices.map(Number))]
            .filter((n) => Number.isInteger(n) && n >= 0 && n < options.length)
            .sort((a, b) => a - b)
        : [];
      q.correctIndices = picked.length > 0 ? picked : [...(fallback.correctIndices || [0])];
    } else {
      const idx = Number(r.answerIndex);
      q.answerIndex =
        Number.isInteger(idx) && idx >= 0 && idx < options.length
          ? idx
          : (fallback.answerIndex ?? fallback.correctIndex ?? 0);
    }
    return q;
  });

  const hashtags = base.hashtags.map(
    (fallback, i) => formatHashtag(raw.hashtags?.[i]) || fallback
  );

  return {
    videoUrl: cleanMediaUrl(raw.videoUrl),
    audioUrl: cleanMediaUrl(raw.audioUrl) || '',
    sentences,
    vocab,
    questions,
    propsPrompt: cleanText(raw.propsPrompt, 140, base.propsPrompt),
    sentenceStarters: base.sentenceStarters.map((fallback, i) =>
      cleanText(raw.sentenceStarters?.[i], 80, fallback)
    ),
    hashtags
  };
}

/**
 * Applies synced teacher overrides (map of stationId -> content) onto STATIONS
 * in place. Stations without an override are restored to their defaults.
 */
export function applyStationContentOverrides(overrides) {
  for (const sid of STATION_ORDER) {
    const defaults = DEFAULT_STATION_CONTENT[sid];
    const override = overrides?.[sid] ? sanitizeStationContent(sid, overrides[sid]) : null;
    const source = JSON.parse(JSON.stringify(override || defaults));
    const station = STATIONS[sid];
    station.videoUrl = source.videoUrl || null;
    station.sentenceTimings =
      station.videoUrl &&
      station.videoUrl === defaults.videoUrl &&
      Array.isArray(defaults.sentenceTimings)
        ? [...defaults.sentenceTimings]
        : null;
    station.audioUrl = source.audioUrl || '';
    station.sentences = source.sentences;
    station.vocab = source.vocab;
    station.questions = source.questions;
    station.propsPrompt = source.propsPrompt;
    station.sentenceStarters = source.sentenceStarters;
    station.hashtags = source.hashtags;
  }
}
