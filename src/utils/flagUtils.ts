/** ISO 3166-1 alpha-2 codes used by flagcdn.com */
export const FLAG_CODE: Record<string, string> = {
  'Antigua & Barbuda': 'ag',
  'Bahamas':           'bs',
  'Belize':            'bz',
  'Cambodia':          'kh',
  'Cayman Islands':    'ky',
  'China':             'cn',
  'Cyprus':            'cy',
  'Gibraltar':         'gi',
  'Greece':            'gr',
  'Hong Kong':         'hk',
  'Iceland':           'is',
  'Indonesia':         'id',
  'Isle of Man':       'im',
  'Japan':             'jp',
  'Korea Republic':    'kr',
  'Liberia':           'lr',
  'Malta':             'mt',
  'Marshall Islands':  'mh',
  'New Zealand':       'nz',
  'Norway':            'no',
  'Palau':             'pw',
  'Panama':            'pa',
  'Philippines':       'ph',
  'Singapore':         'sg',
  'South Africa':      'za',
  'South Korea':       'kr',
  'Spain':             'es',
  'Taiwan':            'tw',
  'Thailand':          'th',
  'Tuvalu':            'tv',
  'Vietnam':           'vn',
};

/** Returns a 40-px wide flag image URL from flagcdn.com, or null if unknown. */
export function flagImgUrl(country: string): string | null {
  const code = FLAG_CODE[country];
  return code ? `https://flagcdn.com/w40/${code}.png` : null;
}
