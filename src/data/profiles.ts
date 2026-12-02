import type { CallerProfile } from '../types';

export const LOCATION_OPTIONS: string[] = [
  'కడప (Kadapa)',
  'అనంతపురం (Anantapur)',
  'నెల్లూరు (Nellore)',
  'మాదాపూర్, వార్డ్ 14 (Madhapur, Ward 14)',
  'కూకట్‌పల్లి, వార్డ్ 124 (Kukatpally, Ward 124)',
  'గుంటూరు తూర్పు (Guntur East)',
];

export const DEFAULT_PROFILES: CallerProfile[] = [
  {
    id: 'prof-kadapa',
    name: 'రవి కుమార్ రెడ్డి (Ravi Kumar Reddy)',
    area: 'కడప (Kadapa)',
    phone: '+91 98480 11223',
    leaderName: 'మాధవి రెడ్డి (Madhavi Reddy)',
    constituency: 'Kadapa',
  },
  {
    id: 'prof-anantapur',
    name: 'లక్ష్మి నారాయణ (Lakshmi Narayana)',
    area: 'అనంతపురం (Anantapur)',
    phone: '+91 98490 44556',
    leaderName: 'దగ్గుపాటి వెంకటేశ్వర ప్రసాద్ (D. Venkateswara Prasad)',
    constituency: 'Anantapur Urban',
  },
  {
    id: 'prof-nellore',
    name: 'శ్రీనివాస్ రావు (Srinivas Rao)',
    area: 'నెల్లూరు (Nellore)',
    phone: '+91 99120 77889',
    leaderName: 'పొంగూరు నారాయణ (Ponguru Narayana)',
    constituency: 'Nellore City',
  },
  {
    id: 'prof-madhapur',
    name: 'కిరణ్ కుమార్ (Kiran Kumar)',
    area: 'మాదాపూర్, వార్డ్ 14 (Madhapur, Ward 14)',
    phone: '+91 98481 33445',
    leaderName: 'వెంకటేష్ రావు (Venkatesh Rao)',
    constituency: 'Serilingampally',
  },
  {
    id: 'prof-kukatpally',
    name: 'లక్ష్మి దేవి (Lakshmi Devi)',
    area: 'కూకట్‌పల్లి, వార్డ్ 124 (Kukatpally, Ward 124)',
    phone: '+91 98491 55667',
    leaderName: 'మాధవరం కృష్ణారావు (M. Krishna Rao)',
    constituency: 'Kukatpally',
  },
  {
    id: 'prof-guntur',
    name: 'ప్రసాద్ రెడ్డి (Prasad Reddy)',
    area: 'గుంటూరు తూర్పు (Guntur East)',
    phone: '+91 99121 88990',
    leaderName: 'నజీర్ అహ్మద్ (Nazeer Ahmed)',
    constituency: 'Guntur East',
  },
];
