export interface CallerProfile {
  id: string;
  name: string;
  area: string;
  phone: string;
  leaderName: string;
  constituency?: string;
}

export interface InterviewQuestion {
  id: 'intro' | 'support' | 'performance' | 'additional';
  order: number;
  labelTelugu: string;
  labelEnglish: string;
  textTelugu: string;
  textEnglish: string;
}

export function buildInterviewQuestions(profile: CallerProfile): {
  questions: InterviewQuestion[];
  closingTelugu: string;
  closingEnglish: string;
} {
  const callerName = profile.name?.trim() || 'మిత్రమా';
  const leaderName = profile.leaderName?.trim() || 'మీ స్థానిక నాయకుడు';

  const questions: InterviewQuestion[] = [
    {
      id: 'intro',
      order: 1,
      labelTelugu: 'పేరు & ప్రాంతం',
      labelEnglish: 'Name & Area',
      textTelugu: `నమస్కారం ${callerName} గారు! ${leaderName} గారి గురించి మీ అభిప్రాయం తెలుసుకోవడానికి కాల్ చేశాము. ముందుగా మీ పేరు మరియు మీ ప్రాంతం ఒకసారి చెప్తారా?`,
      textEnglish: `Hello ${callerName}! We are calling to get your feedback about ${leaderName}. First, could you please confirm your name and area?`,
    },
    {
      id: 'support',
      order: 2,
      labelTelugu: 'నాయకుడి మద్దతు',
      labelEnglish: 'Leader Support',
      textTelugu: `మీ స్థానిక నాయకుడు ప్రజలకు అండగా ఉంటూ మద్దతు ఇస్తున్నారా? మీరు ఆయనకు మద్దతు ఇస్తున్నారా?`,
      textEnglish: `Is your local leader supportive of the people, and do you support your local leader?`,
    },
    {
      id: 'performance',
      order: 3,
      labelTelugu: 'పనితీరు',
      labelEnglish: 'Leader Performance',
      textTelugu: `మీ స్థానిక నాయకుడి పనితీరు బాగుందా? ఆయన చేసిన పనుల గురించి మీ అభిప్రాయం ఏమిటి?`,
      textEnglish: `Is your local leader's performance good? What do you think about their work?`,
    },
    {
      id: 'additional',
      order: 4,
      labelTelugu: 'ఇతర అభిప్రాయాలు',
      labelEnglish: 'Anything Else to Share',
      textTelugu: `చివరిగా, మీ స్థానిక నాయకుడి గురించి మీరు ఇంకా ఏమైనా చెప్పాలనుకుంటున్నారా?`,
      textEnglish: `Lastly, is there anything else you would like to tell about your local leader?`,
    },
  ];

  return {
    questions,
    closingTelugu:
      'మీ విలువైన అభిప్రాయం పంచుకున్నందుకు హృదయపూర్వక ధన్యవాదాలు! మీ ఫీడ్‌బ్యాక్ కార్డ్ ఇప్పుడు సిద్ధమవుతోంది.',
    closingEnglish:
      'Thank you very much for sharing your valuable feedback! Your feedback card is being prepared now.',
  };
}
