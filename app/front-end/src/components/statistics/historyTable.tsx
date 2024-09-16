import MatchHistory, { MatchRow } from '@/components/table';

export function GameHistoryTable({ playerMatches }: { playerMatches: MatchRow[] }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Match history</h2>
      </div>
      <MatchHistory matches={playerMatches} />
    </section>
  );
}
