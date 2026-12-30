export function normalizeSearchText(text: string) {
  return text.toLowerCase().normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u200c\u200d]/g, ' ').replace(/\p{M}/gu, '');
}
