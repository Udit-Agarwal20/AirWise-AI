"use client";

import { BookOpen } from "lucide-react";
import { useState } from "react";
import { ActionLink, Panel, Status } from "@/components/page-elements";
import type { AssistantAnswer, Topic } from "@/lib/ai/contract";
import { useAssistant, type SelectionContext } from "./provider";

const navigation = { dashboard: "Dashboard", plan: "Daily Plan", indoor: "Indoor guidance", alternatives: "Sustainable Choices",
  impact: "Impact", settings: "Settings", assistant: "Assistant" } as const;

export function AnswerView({ answer, compact = false }: { answer: AssistantAnswer; compact?: boolean }) {
  const sources = Array.from(new Map(answer.cards.flatMap((card) => card.evidence.map((item) => [item.id, item] as const))).values());
  return <div className={`assistant-answer${compact ? " assistant-compact" : ""}`}>
    <div className="intel-inline"><Status>{answer.source === "gemini" ? "Gemini-assisted explanation" : "AirWise rule-based explanation"}</Status>
      {answer.state === "insufficient" && <Status tone="warning">Insufficient information</Status>}
      {answer.demo && <Status>Synthetic demonstration</Status>}
    </div>
    {answer.style === "steps" ? <ol className="assistant-steps">{answer.cards.map((card) => <li key={card.id}>
      <strong>{card.title}</strong><p>{card.body}</p>
      {card.id === "urgent-guidance" && <a href="tel:112" className="text-link">Call 112 in India</a>}
    </li>)}</ol> : answer.cards.map((card) => <section className={card.id === "urgent-guidance" ? "intel-urgent" : undefined} role={card.id === "urgent-guidance" ? "alert" : undefined} key={card.id}>
      <h3>{card.title}</h3><p>{card.body}</p>
      {card.id === "urgent-guidance" && <a href="tel:112" className="text-link">Call 112 in India</a>}
    </section>)}
    {sources.length > 0 && <details className="intel-library">
      <summary>Evidence and sources</summary>
      <ul className="intel-evidence">{sources.map((source) => <li key={source.id}><a href={source.href}>{source.label}</a></li>)}</ul>
    </details>}
    {!compact && <div className="intel-inline">{answer.routes.map((route) => <ActionLink key={route} href={`/${route}`}>{navigation[route]}</ActionLink>)}</div>}
  </div>;
}

export function InlineExplanation({ topic, label, selection }: { topic: Topic; label: string; selection?: SelectionContext }) {
  const assistant = useAssistant();
  const [open, setOpen] = useState("");
  if (!assistant) return null;
  const identity = assistant.scope + JSON.stringify(selection ?? {});
  const showing = open === identity;
  return <div className="assistant-inline">
    <button type="button" className="outline-button" aria-expanded={showing} onClick={() => setOpen(showing ? "" : identity)}>{label}</button>
    {showing && <AnswerView answer={assistant.explain(topic, selection)} compact />}
  </div>;
}

export function DailyBrief() {
  const assistant = useAssistant();
  if (!assistant) return null;
  return <section className="assistant-brief">
    <Panel title="Daily air brief" icon={BookOpen} description="Today’s outdoor context and approved priorities">
      <AnswerView answer={assistant.explain("brief")} />
      <div className="intel-inline">
        <button type="button" className="outline-button" disabled={assistant.waiting || assistant.city === "No city selected"}
          onClick={assistant.refresh}>Refresh outdoor context</button>
        <ActionLink href="/assistant">Ask about this brief</ActionLink>
      </div>
    </Panel>
  </section>;
}
