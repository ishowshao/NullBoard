export const fixedChallengeUrls = {
  stamp: 'https://ishowshao.github.io/NullBoard/?challenge=stamp',
  audit: 'https://ishowshao.github.io/NullBoard/?challenge=audit',
  queue: 'https://ishowshao.github.io/NullBoard/?challenge=queue',
  department: 'https://ishowshao.github.io/NullBoard/?challenge=department',
  ledger: 'https://ishowshao.github.io/NullBoard/?challenge=ledger',
  alternating: 'https://ishowshao.github.io/NullBoard/?challenge=alternating',
  pairs: 'https://ishowshao.github.io/NullBoard/?challenge=pairs',
  route: 'https://ishowshao.github.io/NullBoard/?challenge=route',
};

export type FixedChallenge = keyof typeof fixedChallengeUrls;

export function sharedFixedChallenge(search: string): FixedChallenge | undefined {
  const challenges = new URLSearchParams(search).getAll('challenge');
  const [challenge] = challenges;
  return challenges.length === 1 && (challenge === 'stamp' || challenge === 'audit' || challenge === 'queue' || challenge === 'department' || challenge === 'alternating' || challenge === 'ledger' || challenge === 'pairs' || challenge === 'route')
    ? challenge
    : undefined;
}
