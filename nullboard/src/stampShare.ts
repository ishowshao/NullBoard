export const fixedChallengeUrls = {
  stamp: 'https://ishowshao.github.io/NullBoard/?challenge=stamp',
  audit: 'https://ishowshao.github.io/NullBoard/?challenge=audit',
};

export type FixedChallenge = keyof typeof fixedChallengeUrls;

export function sharedFixedChallenge(search: string): FixedChallenge | undefined {
  const challenges = new URLSearchParams(search).getAll('challenge');
  const [challenge] = challenges;
  return challenges.length === 1 && (challenge === 'stamp' || challenge === 'audit')
    ? challenge
    : undefined;
}
