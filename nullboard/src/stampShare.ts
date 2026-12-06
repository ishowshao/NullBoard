export const stampChallengeUrl = 'https://ishowshao.github.io/NullBoard/?challenge=stamp';

export function isStampInvitation(search: string): boolean {
  const challenges = new URLSearchParams(search).getAll('challenge');
  return challenges.length === 1 && challenges[0] === 'stamp';
}
