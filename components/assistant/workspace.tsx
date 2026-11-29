"use client";

import { ArrowDownRight, ArrowUp, CalendarDays, ChartNoAxesColumnIncreasing, House, Route, ShieldCheck, Wind } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AtmosphericFlow } from "@/components/design-system/atmospheric-flow";
import { AnswerEntry } from "@/components/design-system/motion";
import { useProfile } from "@/components/profile/profile-provider";
import { Panel, Status } from "@/components/page-elements";
import { buildContext } from "@/lib/ai/context";
import { renderAnswer } from "@/lib/ai/grounding";
import { answerSchema, topics, type AssistantAnswer, type Topic } from "@/lib/ai/contract";
import { AnswerView } from "./explanations";
import { useAssistant } from "./provider";

const demoTopics = ["pollutant", "air", "limits", "proxy"] as const;
const providerMessage = {
  local: "", assisted: "The model selected approved cards from the synthetic context.",
  disabled: "Gemini is unavailable. The rule-based explanation is shown.",
  unauthorized: "This request is not authorized for the private demonstration. The rule-based explanation is shown.",
  busy: "The private demo limit was reached. The rule-based explanation is shown.",
  timeout: "Gemini timed out. The rule-based explanation is shown.",
  quota: "Gemini quota was unavailable. The rule-based explanation is shown.",
  blocked: "The provider blocked this response. The rule-based explanation is shown.",
  malformed: "The provider response did not pass verification. The rule-based explanation is shown.",
  unavailable: "Gemini is unavailable. The rule-based explanation is shown.",
};

export function PrivateDemo() {
  const [topic, setTopic] = useState<typeof demoTopics[number]>("pollutant");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const cancel = () => { request.current?.abort(); request.current = null; setBusy(false); };
  async function generate() {
    if (request.current || !/^[a-f0-9]{64}$/.test(token)) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setAnswer(null); setToken("");
    try {
      const response = await fetch("/api/assistant", { method: "POST", cache: "no-store", signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ mode: "demo", topic }) });
      const parsed = answerSchema.safeParse(await response.json());
      if (!parsed.success || !parsed.data.demo || parsed.data.intent !== topic) throw new Error("Invalid response");
      if (!controller.signal.aborted) setAnswer(parsed.data);
    } catch {
      if (!controller.signal.aborted) {
        setAnswer(renderAnswer(buildContext(topic, { now: Date.now(), demo: true }), "unavailable"));
      }
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }
  return <Panel title="Private Gemini demonstration" icon={ShieldCheck} description="Adult developer access · Synthetic examples">
    <p>Only the selected predefined topic and approved public text reach Gemini. Your conversation and saved context stay in this tab.</p>
    <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); void generate(); }}>
      <label className="intel-field">Synthetic topic
        <select value={topic} onChange={(event) => setTopic(event.target.value as typeof topic)}>
          {demoTopics.map((id) => <option key={id} value={id}>{topics[id]}</option>)}
        </select>
      </label>
      <label className="intel-field">Private demo token
        <input type="password" value={token} autoComplete="off" maxLength={64} onChange={(event) => setToken(event.target.value)} />
      </label>
      <div className="intel-inline">
        <button className="button-link" type="submit" disabled={busy || token.length !== 64}>
          {answer && answer.provider !== "assisted" ? "Retry synthetic explanation" : "Generate synthetic explanation"}</button>
        {busy && <button className="outline-button" type="button" onClick={cancel}>Cancel generation</button>}
        {answer && <button className="outline-button" type="button" onClick={() => { cancel(); setAnswer(null); setToken(""); }}>Clear demonstration</button>}
      </div>
    </form>
    {busy && <p role="status">Waiting for a structured Gemini response…</p>}
    {answer && <><p role="status">{providerMessage[answer.provider]}</p><AnswerView answer={answer} compact /></>}
  </Panel>;
}

const suggestions = [
  { topic: "air", icon: Wind, description: "Interpret the modeled conditions for your selected city." },
  { topic: "plan", icon: CalendarDays, description: "Understand an adaptation in your daily plan." },
  { topic: "indoor", icon: House, description: "See which household actions fit your circumstances." },
  { topic: "alternatives", icon: Route, description: "Explore what changes when you travel differently." },
  { topic: "impact", icon: ChartNoAxesColumnIncreasing, description: "Understand the assumptions behind your comparison." },
] as const;

export function AssistantWorkspace({ demoAvailable }: { demoAvailable: boolean }) {
  const assistant = useAssistant();
  const { demo } = useProfile();
  const showPrivateDemo = demoAvailable && !demo;
  const [draft, setDraft] = useState<{ owner?: string; question: string; topic?: Topic }>({ owner: assistant?.ownerScope, question: "" });
  const [reset, setReset] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef<HTMLLIElement>(null);
  const followAnswer = useRef(false);
  const owner = assistant?.ownerScope;
  if (draft.owner !== owner) setDraft({ owner, question: "" });
  const question = draft.owner === owner ? draft.question : "";
  const topic = draft.owner === owner ? draft.topic : undefined;
  const count = assistant?.turns.length ?? 0;
  const lastId = assistant?.turns.at(-1)?.id;
  useLayoutEffect(() => {
    if (!followAnswer.current || !lastId || !latest.current) return;
    followAnswer.current = false;
    latest.current.focus({ preventScroll: true });
    latest.current.scrollIntoView({ block: "start" });
  }, [lastId]);
  if (!assistant) return null;

  function setQuestion(value: string, choice?: Topic) { setDraft({ owner, question: value, topic: choice }); }
  function ask(choice: Topic | undefined, value: string) {
    if (!choice && !value) return;
    followAnswer.current = true;
    assistant?.ask(choice ?? "air", choice ? undefined : value);
    setQuestion("");
  }

  return <div className="assistant-workspace intel-stack">
    <div className="assistant-context">
      <Status>Rule-based assistant available</Status>
      <span>{assistant.city}</span>
      {assistant.waiting && <span role="status">Checking outdoor context…</span>}
      <p>{showPrivateDemo ? "Gemini is available separately for an authorized synthetic demonstration."
        : "External Gemini processing is disabled."} Conversation stays in this tab.</p>
    </div>
    <section className="assistant-conversation" aria-labelledby="assistant-conversation">
      {count ? <>
        <h2 id="assistant-conversation" className="sr-only">Conversation</h2>
        <ol className="assistant-turns" aria-label="Conversation messages">
          {assistant.turns.map((turn, index) => <AnswerEntry key={turn.id} ref={index === count - 1 ? latest : undefined} tabIndex={-1}>
            <p className="assistant-question"><span>You</span>{turn.question}</p>
            <AnswerView answer={turn.answer} />
          </AnswerEntry>)}
        </ol>
      </> : <div className="assistant-welcome">
        <div className="assistant-intro">
          <AtmosphericFlow />
          <span className="assistant-orbit"><Wind size={23} aria-hidden="true" /></span>
          <h2 id="assistant-conversation">What would you like to understand?</h2>
          <p>Explore the evidence behind your air readings, routine and travel choices.</p>
        </div>
        <div className="assistant-suggestions">
          {suggestions.map(({ topic, icon: Icon, description }) => <button key={topic} type="button"
            className="assistant-suggestion" onClick={() => ask(topic, "")}>
            <Icon aria-hidden="true" size={19} /><span><strong>{topics[topic]}</strong><small>{description}</small></span>
            <ArrowDownRight aria-hidden="true" size={15} />
          </button>)}
        </div>
      </div>}
      <p className="sr-only" role="status">{count
        ? `Answer ready: ${assistant.turns.at(-1)?.answer.cards[0].title}` : "Conversation has no messages"}</p>
      <form className="assistant-composer assistant-primary-composer" onSubmit={(event) => {
        event.preventDefault();
        ask(topic, question.trim());
      }}>
        <label htmlFor="assistant-question">Your question</label>
        <div className="assistant-entry">
          <input id="assistant-question" ref={input} type="text" value={question} maxLength={400}
            onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about PM2.5, your plan or a travel choice" />
          <button type="submit" className="button-link" disabled={!question.trim()}>
            <ArrowUp size={17} aria-hidden="true" /><span>Ask AirWise</span>
          </button>
        </div>
        <div className="assistant-composer-actions">
          <details className="assistant-topic-picker">
            <summary>Browse supported questions</summary>
            <label className="intel-field">Supported question
              <select value={topic ?? ""} onChange={(event) => {
                const selected = event.target.value as Topic | "";
                setQuestion(selected ? topics[selected] : "", selected || undefined);
              }}>
                <option value="">Select a question</option>
                {Object.entries(topics).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
              </select>
            </label>
          </details>
          {!!count && <button type="button" className="outline-button" onClick={() => {
            assistant.clear();
            setQuestion("");
            setReset((value) => value + 1);
            input.current?.focus({ preventScroll: true });
          }}>Clear conversation</button>}
        </div>
      </form>
    </section>
    {showPrivateDemo && <aside className="assistant-developer" aria-label="Developer tools">
      <PrivateDemo key={assistant.ownerScope + ":" + reset} />
    </aside>}
  </div>;
}
