import { evidence, type EvidenceId } from "@/data/guidance/phase6-sources";

export function EvidenceLinks({ ids }: { ids: readonly EvidenceId[] }) {
  if (!ids.length) return <p>AirWise feasibility rule.</p>;
  return <ul className="intel-evidence">{ids.map((id) => {
    const source = evidence[id];
    return <li key={id}><a href={source.url}>{source.organization} · {source.title}</a></li>;
  })}</ul>;
}
