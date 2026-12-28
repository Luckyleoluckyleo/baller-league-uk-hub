import season4Data from '../data/season4.json';
import { CURRENT_SEASON, playedMatches, standingsFor, teamMeta, teamColor } from './league';

export function finalFourEvent(): any {
  return (season4Data as any).finalFour;
}

export function finalFourPreviewSlug(homeSlug: string, awaySlug: string): string {
  return `${homeSlug}-vs-${awaySlug}-final-four-preview`;
}

export function finalFourReady(season: number | string = CURRENT_SEASON): boolean {
  if (!finalFourEvent()) return false;
  const standings = standingsFor(season);
  return standings.length === 12 && standings.every((r: any) => (r.played || 0) >= 11);
}

export function matchPath(season: number | string, m: any): string {
  return `/match/s${season}-${m.homeSlug}-vs-${m.awaySlug}-gw${m.gameweek}`;
}

export function reportPath(m: any): string {
  return `/news/${m.homeSlug}-vs-${m.awaySlug}-gw${m.gameweek}`;
}

export function matchWinnerSlug(m: any): string | null {
  if (!m) return null;
  if (m.homeScore > m.awayScore) return m.homeSlug;
  if (m.awayScore > m.homeScore) return m.awaySlug;
  const so = m.shootout;
  if (so && so.home !== so.away) return so.home > so.away ? m.homeSlug : m.awaySlug;
  return null;
}

export function bracketH2H(regular: any[], aSlug: string, bSlug: string) {
  return regular
    .filter(
      (m: any) =>
        (m.homeSlug === aSlug && m.awaySlug === bSlug) ||
        (m.homeSlug === bSlug && m.awaySlug === aSlug)
    )
    .sort((a: any, b: any) => a.gameweek - b.gameweek)
    .map((m: any) => ({
      gw: m.gameweek,
      home: m.homeTeam,
      away: m.awayTeam,
      homeSlug: m.homeSlug,
      awaySlug: m.awaySlug,
      hs: m.homeScore,
      as: m.awayScore,
    }));
}

export function finalFourBracket(season: number | string = CURRENT_SEASON) {
  const ff = finalFourEvent();
  const regular = playedMatches(season).filter((m: any) => m.gameweek <= 11);
  const playoffMatches = playedMatches(season).filter((m: any) => m.gameweek > 11);
  const standings = standingsFor(season);

  const gw11Complete =
    standings.length === 12 && standings.every((r: any) => (r.played || 0) >= 11);

  const managerLists: Record<string, string[]> = {};
  for (const m of ((season4Data as any).managers || []) as any[]) {
    if (m.status === 'unconfirmed') continue;
    (managerLists[m.teamSlug] ||= []).push(m.name);
  }
  const managerFor = (slug: string) =>
    managerLists[slug]?.length ? managerLists[slug].join(' & ') : 'Manager TBC';

  const topFourTeams = standings.slice(0, 4).map((r: any) => {
    const meta: any = teamMeta(r.slug);
    return {
      ...r,
      name: meta?.team ?? r.team,
      emoji: meta?.emoji ?? r.emoji ?? '⚽',
      color: teamColor(r.slug),
      manager: managerFor(r.slug),
    };
  });

  const findPlayoff = (a: string, b: string) =>
    playoffMatches.find(
      (m: any) =>
        (m.homeSlug === a && m.awaySlug === b) ||
        (m.homeSlug === b && m.awaySlug === a)
    );

  const seed1 = topFourTeams[0];
  const seed2 = topFourTeams[1];
  const seed3 = topFourTeams[2];
  const seed4 = topFourTeams[3];

  const sf1Match = seed1 && seed4 ? findPlayoff(seed1.slug, seed4.slug) : undefined;
  const sf2Match = seed2 && seed3 ? findPlayoff(seed2.slug, seed3.slug) : undefined;
  const finalMatch = playoffMatches.find((m: any) => m !== sf1Match && m !== sf2Match);

  const semis = [
    { label: 'Semi-Final 1', high: seed1, low: seed4, match: sf1Match },
    { label: 'Semi-Final 2', high: seed2, low: seed3, match: sf2Match },
  ].filter((s) => s.high && s.low);

  const finalistFrom = (semi: any) => {
    const slug = matchWinnerSlug(semi?.match);
    if (!slug) return null;
    const meta: any = teamMeta(slug);
    return { slug, name: meta?.team ?? slug, emoji: meta?.emoji ?? '⚽' };
  };
  const finalists = semis.length === 2 ? [finalistFrom(semis[0]), finalistFrom(semis[1])] : [];

  return {
    season,
    ff,
    regular,
    playoffMatches,
    standings,
    topFourTeams,
    gw11Complete,
    semis,
    finalMatch,
    finalists,
  };
}
