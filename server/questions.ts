export type InterviewLanguageCode = 'te-IN' | 'en-IN';

export interface LanguageOption {
  code: InterviewLanguageCode;
  shortCode: 'te' | 'en';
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
  gender?: 'male' | 'female';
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
    gender: 'male',
  },
  {
    id: 'reg-anantapur-ysrcp',
    regionName: 'Anantapur',
    regionLocal: 'అనంతపురం',
    leaderName: 'Anantha Venkatarami Reddy',
    leaderLocal: 'అనంత వెంకటరామిరెడ్డి',
    party: 'YSRCP',
    gender: 'male',
  },
  {
    id: 'reg-nellore-ysrcp',
    regionName: 'Nellore',
    regionLocal: 'నెల్లూరు',
    leaderName: 'Md. Khaleel Ahmed',
    leaderLocal: 'మహమ్మద్ ఖలీల్ అహ్మద్',
    party: 'YSRCP',
    gender: 'male',
  },
  {
    id: 'reg-badvel-ysrcp',
    regionName: 'Badvel',
    regionLocal: 'బద్వేల్',
    leaderName: 'Dasari Sudha',
    leaderLocal: 'దాసరి సుధ',
    party: 'YSRCP',
    gender: 'female',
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
      'నమస్కారం {name} గారు! బాగున్నారా? {area} లో {leader} గారి గురించి మీ చిన్న అభిప్రాయం తెలుసుకోవాలనుకుంటున్నాము. ముందుగా మీ పేరు, ఊరు ఒకసారి చెప్తారా?',
    textEnglish:
      'Hello {name}! How are you? We would love to hear your quick feedback about {leader} in {area}. First, could you tell us your name and area?',
  },
  {
    id: 'support',
    labelTelugu: 'నాయకుడి మద్దతు',
    labelEnglish: 'Leader Support',
    textTelugu:
      'సరే అండి. {area} ప్రజలకు {leader} గారు అండగా ఉంటూ సహాయం చేస్తున్నారా? మీరు ఆయనకు మద్దతు ఇస్తున్నారా?',
    textEnglish:
      'Okay, thank you. Is {leader} supportive and helpful to the people in {area}, and do you support {leader}?',
  },
  {
    id: 'performance',
    labelTelugu: 'పనితీరు',
    labelEnglish: 'Leader Performance',
    textTelugu:
      'మరి {leader} గారి పనితీరు ఎలా ఉంది? {area} లో ఆయన చేసిన పనులు మీకు బాగున్నాయా?',
    textEnglish:
      "How is {leader}'s performance? Are you happy with {leader}'s work in {area}?",
  },
  {
    id: 'additional',
    labelTelugu: 'ఇతర అభిప్రాయాలు',
    labelEnglish: 'Anything Else',
    textTelugu:
      'చివరిగా, {leader} గారి గురించి మీరు ఇంకా ఏమైనా చెప్పాలనుకుంటున్నారా?',
    textEnglish:
      'Lastly, is there anything else you would like to share about {leader}?',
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

  const leaderGender: 'male' | 'female' =
    matchedRegion?.gender === 'female' ? 'female' : 'male';

  const applyGenderPronouns = (text: string, local: boolean) => {
    if (local) {
      if (leaderGender === 'female') {
        return text
          .replace(/ఆయనకు/g, 'ఆమెకు')
          .replace(/ఆయనను/g, 'ఆమెను')
          .replace(/ఆయనతో/g, 'ఆమెతో')
          .replace(/ఆయన/g, 'ఆమె')
          .replace(/నాయకుడు/g, 'నాయకురాలు');
      }
      return text
        .replace(/ఆమెకు/g, 'ఆయనకు')
        .replace(/ఆమెను/g, 'ఆయనను')
        .replace(/ఆమెతో/g, 'ఆయనతో')
        .replace(/ఆమె/g, 'ఆయన')
        .replace(/నాయకురాలు/g, 'నాయకుడు');
    }
    if (leaderGender === 'female') {
      return text
        .replace(/\bhim\b/gi, 'her')
        .replace(/\bhis\b/gi, 'her')
        .replace(/\bhe\b/gi, 'she');
    }
    return text;
  };

  const applyVars = (text: string, local: boolean) =>
    applyGenderPronouns(
      text
        .replace(/\{name\}/gi, local ? callerLocal : callerEn)
        .replace(/\{leader\}/gi, local ? leaderLocal : leaderEn)
        .replace(/\{area\}/gi, local ? areaLocal : areaEn),
      local
    );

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
    closingTelugu:
      isTelugu && callerLocal && callerLocal !== 'మిత్రమా'
        ? `${callerLocal} గారు, ${langOpt.closingLocal}`
        : isEnglish && callerEn && callerEn !== 'Friend'
          ? `Thank you, ${callerEn}! Your feedback card is being prepared now.`
          : langOpt.closingLocal,
    closingEnglish:
      callerEn && callerEn !== 'Friend'
        ? `Thank you, ${callerEn}, for sharing your valuable feedback! Your feedback card is being prepared now.`
        : langOpt.closingEnglish,
  };
}
