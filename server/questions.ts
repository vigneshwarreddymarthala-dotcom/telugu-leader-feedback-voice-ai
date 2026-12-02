export type InterviewLanguageCode =
  | 'te-IN'
  | 'en-IN'
  | 'hi-IN'
  | 'ta-IN'
  | 'kn-IN';

export interface LanguageOption {
  code: InterviewLanguageCode;
  shortCode: 'te' | 'en' | 'hi' | 'ta' | 'kn';
  nameNative: string;
  nameEnglish: string;
  closingLocal: string;
  closingEnglish: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'te-IN',
    shortCode: 'te',
    nameNative: 'తెలుగు',
    nameEnglish: 'Telugu',
    closingLocal:
      'మీ విలువైన అభిప్రాయం పంచుకున్నందుకు హృదయపూర్వక ధన్యవాదాలు! మీ ఫీడ్‌బ్యాక్ కార్డ్ ఇప్పుడు సిద్ధమవుతోంది.',
    closingEnglish:
      'Thank you very much for sharing your valuable feedback! Your feedback card is being prepared now.',
  },
  {
    code: 'en-IN',
    shortCode: 'en',
    nameNative: 'English',
    nameEnglish: 'English',
    closingLocal:
      'Thank you very much for sharing your valuable feedback! Your feedback card is being prepared now.',
    closingEnglish:
      'Thank you very much for sharing your valuable feedback! Your feedback card is being prepared now.',
  },
  {
    code: 'hi-IN',
    shortCode: 'hi',
    nameNative: 'हिन्दी',
    nameEnglish: 'Hindi',
    closingLocal:
      'अपनी महत्वपूर्ण राय साझा करने के लिए धन्यवाद! आपका फीडबैक कार्ड तैयार किया जा रहा है।',
    closingEnglish:
      'Thank you very much for sharing your valuable feedback! Your feedback card is being prepared now.',
  },
  {
    code: 'ta-IN',
    shortCode: 'ta',
    nameNative: 'தமிழ்',
    nameEnglish: 'Tamil',
    closingLocal:
      'உங்கள் மதிப்புமிக்க கருத்தை பகிர்ந்தமைக்கு நன்றி! உங்கள் பின்னூட்ட அட்டை தயாராகி வருகிறது.',
    closingEnglish:
      'Thank you very much for sharing your valuable feedback! Your feedback card is being prepared now.',
  },
  {
    code: 'kn-IN',
    shortCode: 'kn',
    nameNative: 'ಕನ್ನಡ',
    nameEnglish: 'Kannada',
    closingLocal:
      'ನಿಮ್ಮ ಅಮೂಲ್ಯ ಅಭಿಪ್ರಾಯ ಹಂಚಿಕೊಂಡಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಫೀಡ್‌ಬ್ಯಾಕ್ ಕಾರ್ಡ್ ಸಿದ್ಧವಾಗುತ್ತಿದೆ.',
    closingEnglish:
      'Thank you very much for sharing your valuable feedback! Your feedback card is being prepared now.',
  },
];

export function getLanguageOption(code?: string): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0]
  );
}

export interface RegionLeader {
  id: string;
  regionName: string;
  regionLocal?: string;
  leaderName: string;
  leaderLocal?: string;
  party?: string;
}

export const PARTY_OPTIONS = [
  'YSRCP',
  'Congress',
  'TDP',
  'Janasena',
  'BJP',
  'BRS',
  'Other',
];

export const DEFAULT_REGIONS: RegionLeader[] = [
  {
    id: 'reg-kadapa-ysrcp',
    regionName: 'Kadapa',
    regionLocal: 'కడప',
    leaderName: 'S. B. Amzath Basha',
    leaderLocal: 'ఎస్.బి. అంజాద్ బాషా',
    party: 'YSRCP',
  },
  {
    id: 'reg-kadapa-congress',
    regionName: 'Kadapa',
    regionLocal: 'కడప',
    leaderName: 'Y. S. Sharmila Reddy',
    leaderLocal: 'వై.ఎస్. షర్మిల రెడ్డి',
    party: 'Congress',
  },
  {
    id: 'reg-anantapur-ysrcp',
    regionName: 'Anantapur',
    regionLocal: 'అనంతపురం',
    leaderName: 'Anantha Venkatarami Reddy',
    leaderLocal: 'అనంత వెంకటరామిరెడ్డి',
    party: 'YSRCP',
  },
  {
    id: 'reg-anantapur-congress',
    regionName: 'Anantapur',
    regionLocal: 'అనంతపురం',
    leaderName: 'Vajrala Bhaskar Reddy',
    leaderLocal: 'వజ్రాల భాస్కర్ రెడ్డి',
    party: 'Congress',
  },
  {
    id: 'reg-nellore-ysrcp',
    regionName: 'Nellore',
    regionLocal: 'నెల్లూరు',
    leaderName: 'Md. Khaleel Ahmed',
    leaderLocal: 'మహమ్మద్ ఖలీల్ అహ్మద్',
    party: 'YSRCP',
  },
  {
    id: 'reg-nellore-congress',
    regionName: 'Nellore',
    regionLocal: 'నెల్లూరు',
    leaderName: 'Chintala Srinivasulu',
    leaderLocal: 'చింతల శ్రీనివాసులు',
    party: 'Congress',
  },
  {
    id: 'reg-badvel-ysrcp',
    regionName: 'Badvel',
    regionLocal: 'బద్వేల్',
    leaderName: 'Dasari Sudha',
    leaderLocal: 'దాసరి సుధ',
    party: 'YSRCP',
  },
  {
    id: 'reg-badvel-congress',
    regionName: 'Badvel',
    regionLocal: 'బద్వేల్',
    leaderName: 'Neerugattu Vijaya Jyothi',
    leaderLocal: 'నీరుగట్టు విజయ జ్యోతి',
    party: 'Congress',
  },
];

export interface CallerProfile {
  id: string;
  name: string;
  area: string;
  phone: string;
  leaderName: string;
  constituency?: string;
}

export interface QuestionTemplate {
  id: string;
  labelTelugu: string;
  labelEnglish: string;
  textTelugu: string;
  textEnglish: string;
}

export interface InterviewConfig {
  language: InterviewLanguageCode;
  templates: QuestionTemplate[];
}

export interface InterviewQuestion {
  id: string;
  order: number;
  labelTelugu: string;
  labelEnglish: string;
  textTelugu: string;
  textEnglish: string;
}

export const DEFAULT_QUESTION_TEMPLATES: QuestionTemplate[] = [
  {
    id: 'intro',
    labelTelugu: 'పేరు & ప్రాంతం',
    labelEnglish: 'Name & Region',
    textTelugu:
      'నమస్కారం {name} గారు! {area} నాయకుడు {leader} గారి గురించి మీ అభిప్రాయం తెలుసుకోవడానికి కాల్ చేశాము. ముందుగా మీ పేరు మరియు మీ ప్రాంతం ఒకసారి చెప్తారా?',
    textEnglish:
      'Hello {name}! We are calling to get your feedback about {leader} in {area}. First, could you please confirm your name and area?',
  },
  {
    id: 'support',
    labelTelugu: 'నాయకుడి మద్దతు',
    labelEnglish: 'Leader Support',
    textTelugu:
      '{area} ప్రజలకు {leader} గారు అండగా ఉంటూ మద్దతు ఇస్తున్నారా? మీరు {leader} గారికి మద్దతు ఇస్తున్నారా?',
    textEnglish:
      'Is {leader} supportive of the people in {area}, and do you support {leader}?',
  },
  {
    id: 'performance',
    labelTelugu: 'పనితీరు',
    labelEnglish: 'Leader Performance',
    textTelugu:
      '{leader} గారి పనితీరు బాగుందా? {area} లో {leader} గారు చేసిన పనుల గురించి మీ అభిప్రాయం ఏమిటి?',
    textEnglish:
      "Is {leader}'s performance good? What do you think about {leader}'s work in {area}?",
  },
  {
    id: 'additional',
    labelTelugu: 'ఇతర అభిప్రాయాలు',
    labelEnglish: 'Anything Else',
    textTelugu:
      'చివరిగా, {leader} గారి గురించి మీరు ఇంకా ఏమైనా చెప్పాలనుకుంటున్నారా?',
    textEnglish:
      'Lastly, is there anything else you would like to tell about {leader}?',
  },
];

export const DEFAULT_INTERVIEW_CONFIG: InterviewConfig = {
  language: 'te-IN',
  templates: DEFAULT_QUESTION_TEMPLATES,
};

function cleanDisplayPart(val: string, preferLocal: boolean): string {
  const trimmed = val.trim();
  // If string looks like "కడప (Kadapa)", pick the matching script cleanly for natural speech
  const parenMatch = trimmed.match(/^(.+?)\s*\((.+?)\)$/);
  if (parenMatch) {
    return preferLocal ? parenMatch[1].trim() : parenMatch[2].trim();
  }
  return trimmed;
}

export function buildInterviewQuestions(
  profile: CallerProfile,
  config: InterviewConfig = DEFAULT_INTERVIEW_CONFIG,
  regions: RegionLeader[] = DEFAULT_REGIONS
): {
  language: InterviewLanguageCode;
  languageName: string;
  questions: InterviewQuestion[];
  closingTelugu: string;
  closingEnglish: string;
} {
  const langOpt = getLanguageOption(config.language);
  const isTelugu = langOpt.code === 'te-IN';
  const isEnglish = langOpt.code === 'en-IN';

  // Match by exact leaderName first (since one region can have YSRCP & Congress leaders!), then by region
  const matchedRegion =
    regions.find(
      (r) =>
        profile.leaderName &&
        (r.leaderName.toLowerCase() === profile.leaderName.trim().toLowerCase() ||
          r.leaderLocal === profile.leaderName.trim())
    ) ||
    regions.find(
      (r) =>
        r.regionName.toLowerCase() === profile.area?.trim().toLowerCase() ||
        `${r.regionLocal} (${r.regionName})`.toLowerCase() ===
          profile.area?.trim().toLowerCase() ||
        r.regionLocal === profile.area?.trim()
    );

  const callerLocal = cleanDisplayPart(profile.name || 'మిత్రమా', isTelugu);
  const callerEn = cleanDisplayPart(profile.name || 'Friend', false);

  const areaLocal =
    isTelugu && matchedRegion?.regionLocal
      ? matchedRegion.regionLocal
      : cleanDisplayPart(profile.area || matchedRegion?.regionName || 'your area', isTelugu);
  const areaEn =
    matchedRegion?.regionName ||
    cleanDisplayPart(profile.area || 'your area', false);

  const leaderLocal =
    isTelugu && matchedRegion?.leaderLocal && (!profile.leaderName || profile.leaderName.includes(matchedRegion.leaderName))
      ? matchedRegion.leaderLocal
      : cleanDisplayPart(profile.leaderName || matchedRegion?.leaderName || 'your local leader', isTelugu);
  const leaderEn =
    matchedRegion?.leaderName && (!profile.leaderName || profile.leaderName.includes(matchedRegion.leaderName))
      ? matchedRegion.leaderName
      : cleanDisplayPart(profile.leaderName || 'your local leader', false);

  const applyVars = (text: string, local: boolean) =>
    text
      .replace(/\{name\}/gi, local ? callerLocal : callerEn)
      .replace(/\{leader\}/gi, local ? leaderLocal : leaderEn)
      .replace(/\{area\}/gi, local ? areaLocal : areaEn);

  const activeTemplates =
    Array.isArray(config.templates) && config.templates.length > 0
      ? config.templates
      : DEFAULT_QUESTION_TEMPLATES;

  const questions: InterviewQuestion[] = activeTemplates.map((tpl, idx) => ({
    id: tpl.id || `q_${idx + 1}`,
    order: idx + 1,
    labelTelugu: isEnglish ? tpl.labelEnglish : tpl.labelTelugu || tpl.labelEnglish,
    labelEnglish: tpl.labelEnglish || `Question ${idx + 1}`,
    textTelugu: applyVars(
      isEnglish ? tpl.textEnglish : tpl.textTelugu || tpl.textEnglish,
      !isEnglish
    ),
    textEnglish: applyVars(tpl.textEnglish || tpl.textTelugu, false),
  }));

  return {
    language: langOpt.code,
    languageName: `${langOpt.nameNative} (${langOpt.nameEnglish})`,
    questions,
    closingTelugu: langOpt.closingLocal,
    closingEnglish: langOpt.closingEnglish,
  };
}
