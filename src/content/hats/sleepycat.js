// Drawn by tools/content/make_new.py (change it there, or paint over the rows here).
export default {
  id: 'sleepycat',
  name: 'SLEEPY CAT',
  rarity: 'LEGENDARY',
  pal: { a: '#2e1420', b: '#ffd48a', c: '#f8a848', d: '#ff8f94', e: '#c4602c', f: '#d87a34', g: '#fff4e0', h: '#b8f070', i: '#ffffff', j: '#b8283c' },
  views: {
    side: { ax: 12, ay: 16, rows: [
      '.............a.........a..',
      '............aba.......aca.',
      '.....aaaaaa.abdaaaaaaadca.',
      '...aabebbebaabbcecececcfa.',
      '..abbbebbebabbbccececcccfa',
      '.abbccececcabbccccccccccfa',
      '.abccccccccabbacacccacacfa',
      'abcccccccccabccacgdgcaccfa',
      'abccfffffffacddcgggggcddfa',
      'afaaaaaaaaaaafccgggggcffa.',
      'abbeccbeccbggaafffffffaa..',
      '.acefccefccgga.aaaaaaa....',
      '..aaaaaaaaaaa.............',
    ] },
  },
  // other looks: guard = while the shield is up, hurt = for a moment after a hit (Fighter.hatMood)
  states: {
    hurt: {
      side: { ax: 14, ay: 20, rows: [
        '..aa.......................',
        '.abca.........a.........a..',
        'abbcca....a..aba.......aca.',
        'abccea..aabaaabdaaaaaaadca.',
        '.aecca.abbbebabbcecececcfa.',
        'abcceaabbbebabaacececccaafa',
        '.acca.abbebcabbcaacccaaccfa',
        '.aeccabbccecabchahccchahcfa',
        '..accabcccccabchahgdghahcfa',
        '...aacccccffacccgijjjigccfa',
        '....acccfaaaaafccgjjjgcffa.',
        '....accfa...acaaffgggffaa..',
        '....accfa...accaaaaaaaa....',
        '....acffa...acfa..acfa.....',
        '....aggga...agga..agga.....',
        '....aaaaa...aaaa..aaaa.....',
      ] },
    },
  },
};
