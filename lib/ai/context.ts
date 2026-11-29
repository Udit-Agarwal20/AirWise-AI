import { findCity, type CityId } from "@/data/cities";
import { indoorGuidance, costLabels, type IndoorId } from "@/data/guidance/indoor-guidance";
import { sustainableGuidance, type AlternativeId } from "@/data/guidance/sustainable-guidance";
import { evidence, type EvidenceId } from "@/data/guidance/phase6-sources";
import { guidance } from "@/data/guidance/planner-guidance";
import { assessPlanningEnvironment } from "@/lib/planner/environment";
import { planSchema, type DailyPlan } from "@/lib/planner/contract";
import { emissionEstimateSchema, projections, type EmissionOutcome } from "@/lib/impact/contract";
import { getOutdoorReference } from "@/lib/impact/exposure";
import type { IndoorResult } from "@/lib/indoor/engine";
import type { Comparison } from "@/lib/alternatives/engine";
import { aqiLabels } from "@/lib/air-quality/standards";
import { localTime } from "@/lib/air-quality/freshness";
import { modeOptions } from "@/lib/profile/model";
import { emergencyInstruction, emergencyLabels, gasInstruction, type Emergency } from "@/lib/indoor/emergency";
import { validateEmissionEstimate } from "@/lib/impact/emissions";
import { impactPrimary, impactValue, differenceLabel } from "@/lib/impact/presentation";
import type { Card, GroundedContext, Intent, Source } from "./contract";

const item = (id: string, title: string, body: string, sources: Source[] = []): Card => ({ id, title, body, evidence: sources });
const ref = (...ids: EvidenceId[]): Source[] => ids.map((id) => ({ id, label: `${evidence[id].organization} · ${evidence[id].title}`, href: evidence[id].url }));
const airnow: Source = { id: "us-aqi", label: "AirNow · US AQI basics", href: "https://www.airnow.gov/aqi/aqi-basics/" };
const provider: Source = { id: "cams-model", label: "Open-Meteo · CAMS air-quality data", href: "https://open-meteo.com/en/docs/air-quality-api" };
const epa: Source = { id: "particle-info", label: "US EPA · Particulate matter basics",
  href: "https://www.epa.gov/pm-pollution/particulate-matter-pm-basics" };
const epTime: Source = { id: "outdoor-proxy-method", label: "US EPA · Exposure Factors Handbook",
  href: "https://www.epa.gov/system/files/documents/2025-01/efh-chapter01_508_0.pdf" };

export type ContextInput = {
  cityId?: CityId; weather?: unknown; now: number; revision?: string;
  plan?: DailyPlan; review?: boolean; actionId?: string;
  indoor?: IndoorResult; indoorId?: IndoorId; comparisons?: Comparison[]; alternativeId?: AlternativeId;
  impact?: EmissionOutcome | null; emergency?: Emergency; demo?: boolean;
};

const timing = item("timing-limit", "What regional data can tell you",
  "CAMS represents regional outdoor conditions. Nearby observations and official advisories matter for time-sensitive decisions. AirWise cannot identify a safe exercise or window-opening hour.", [provider, ...ref("cpcb")]);
const stale = item("missing-air", "Current conditions are unverified",
  "A current reading requires a matching city, valid time and sufficient data. An older snapshot or missing information cannot establish present conditions.", [provider, ...ref("cpcb")]);
const indoorLimit = item("indoor-limit", "Indoor air remains unmeasured",
  "Outdoor readings cannot establish conditions inside a home. Keep required ventilation working and check local observations before considering optional window ventilation.", ref("indoor", "cpcb"));
const travelLimit = item("travel-limit", "Check the full trip",
  "A lower vehicle-emissions option can involve more time outdoors or more exertion. Keep fixed commitments and verify access and costs independently.", ref("mobility"));
const impactLimit = item("impact-limit", "How to interpret the estimate",
  "This is a hypothetical per-traveller allocation. It does not establish achieved savings, displaced vehicle trips or a change in citywide air quality.");
const proxy = item("outdoor-proxy", "Outdoor concentration × time",
  "This compares the entered outdoor minutes at one PM2.5 concentration. Divide minutes by 60 for a result in μg·h/m³. It excludes indoor and in-vehicle conditions, inhaled dose and health outcomes.", [epTime]);

export function buildContext(intent: Intent, input: ContextInput): GroundedContext {
  const cards: Card[] = [];
  let routes: GroundedContext["routes"] = ["dashboard"];
  let state: GroundedContext["state"] = "ready";
  const emergency = input.emergency ?? input.indoor?.emergency ?? undefined;
  const demo = !!input.demo;
  if (emergency || intent === "emergency") {
    cards.push(item("urgent-guidance", emergency ? emergencyLabels[emergency] : "Get urgent help",
      emergency ? emergencyInstruction + (emergency === "gas" ? " " + gasInstruction : "") + " Keep alarms active."
        : "If someone cannot breathe or faces immediate danger, call 112 in India or contact local emergency services now.",
      ref("emergency", ...(emergency === "gas" ? ["gas"] as const : emergency === "co" ? ["co"] as const : []))));
    return { id: "urgent-v1", intent: "emergency", state: "safety", cards, required: ["urgent-guidance"], routes: ["indoor"], demo };
  }

  const city = findCity(input.cityId);
  const weather = city ? assessPlanningEnvironment(input.weather, city.id, input.now, true) : null;
  const reading = city ? getOutdoorReference(input.weather, city.id, input.now) : null;
  const plan = planSchema.safeParse(input.plan);
  const activePlan = plan.success && input.revision && plan.data.profileRevision === input.revision
    && (!city || plan.data.cityId === city.id) && !input.review ? plan.data : null;
  const selected = activePlan?.actions.find(({ id }) => id === input.actionId) ?? (!input.actionId ? activePlan?.actions[0] : undefined);
  const air = () => {
    if (!city || !weather?.aqi || !weather.validAt) return stale;
    const kind = weather.source === "modeled" ? "modeled outdoor estimate" : "outdoor station observation";
    return item("air-reading", city.name + " outdoor air",
      `${weather.aqi.value} ${aqiLabels[weather.aqi.standard]} · ${weather.aqi.category} · ${kind}, valid ${localTime(weather.validAt, city.timeZone)}. ${weather.sourceName}. AirWise keeps US AQI and India CPCB AQI distinct. ${weather.source === "modeled" && !weather.issuedAt ? "Model issuance is unavailable." : ""}`,
      weather.aqi.standard === "US_AQI" ? [provider, airnow] : [provider, ...ref("cpcb")]);
  };
  const outdoor = (value: NonNullable<typeof reading>) => item("pm-reading", "Current regional PM2.5 reference",
    `${city?.name} · ${value.value} μg/m³ · ${value.kind}, valid ${localTime(value.validAt, city!.timeZone)}. ${value.provider} / ${value.originalSource}.`, [provider]);
  switch (intent) {
    case "brief":
    case "air": {
      const airCard = air();
      cards.push(airCard, timing);
      if (airCard.id === stale.id) state = "insufficient";
      if (intent === "brief") {
        cards.push(item("plan-status", "Today’s plan", activePlan
          ? `${activePlan.activities.length} saved activities. ${selected ? "Approved priority: " + guidance[selected.ruleId].title + "." : "No applicable suggested adaptation."}`
          : input.plan ? "Refresh your saved plan before relying on the brief." : "Generate a plan to review your saved commitments."));
        routes = ["plan", "indoor", "alternatives", "impact"];
      } else if (reading) cards.push(outdoor(reading));
      break;
    }
    case "pollutant":
      cards.push(item("pm-definition", "What PM2.5 means",
        "PM2.5 describes fine airborne particles up to about 2.5 micrometres in diameter. Concentration in μg/m³ is a mass per air volume, distinct from an AQI category.", [epa]), timing);
      if (reading) cards.push(outdoor(reading));
      break;
    case "plan": {
      routes = ["plan", "settings"];
      if (activePlan && selected) {
        const original = activePlan.activities.find(({ occurrenceId }) => occurrenceId === selected.occurrenceId)?.original;
        const entry = guidance[selected.ruleId];
        if (original) cards.push(item("approved-action", entry.title, `${original.label} · ${original.start} · ${original.duration} min · ${original.schedule}. The original commitment stays as entered. ${entry.rationale} ${entry.condition} ${entry.benefit} ${entry.limitation}`,
          entry.source ? [{ id: selected.ruleId, label: entry.source.organization, href: entry.source.url }] : []));
      }
      if (!cards.length) {
        state = "insufficient";
        cards.push(item("plan-missing", "No current action to explain", input.plan ? "Review or regenerate the plan for the current date and profile." : "Generate a plan to see explanations for the approved actions."));
      }
      cards.push(air(), timing);
      break;
    }
    case "indoor": {
      routes = ["indoor", "settings"];
      const selected = input.indoorId ? input.indoor?.recommendations.find(({ id }) => id === input.indoorId) : input.indoor?.recommendations[0];
      if (selected) {
        const entry = indoorGuidance[selected.id];
        cards.push(item("approved-indoor", entry.title, `${entry.action} ${entry.condition} Equipment: ${entry.equipment}. Budget: ${costLabels[entry.cost]}. ${entry.limits}`, ref(...entry.evidence)));
      }
      cards.push(indoorLimit);
      if (!selected) state = "insufficient";
      break;
    }
    case "alternatives": {
      routes = ["alternatives", "impact"];
      const selected = input.alternativeId ? input.comparisons?.find(({ id }) => id === input.alternativeId) : input.comparisons?.[0];
      if (selected) {
        const entry = sustainableGuidance[selected.id];
        cards.push(item("approved-comparison", entry.title, `${selected.feasibility === "reported" ? "Availability reported." : "Conditional option."} ${entry.conditions} Emissions: ${entry.emissions} Exposure: ${entry.exposure}`, ref(...entry.evidence)));
      } else {
        state = "insufficient";
        cards.push(item("comparison-missing", "No applicable comparison", "Review your transport options and constraints in Sustainable Choices."));
      }
      cards.push(travelLimit);
      break;
    }
    case "impact": {
      routes = ["impact", "alternatives"];
      const checked = emissionEstimateSchema.safeParse(input.impact);
      if (!checked.success || !validateEmissionEstimate(checked.data, checked.data.input, {
        now: Date.parse(checked.data.calculatedAt), authority: { revision: input.revision ?? null, comparisonId: checked.data.input.comparisonId },
      })) {
        state = "insufficient";
        cards.push(item("impact-missing", "No verified estimate to explain", input.impact?.status === "unavailable"
          ? input.impact.message : "Calculate a comparison in Impact with approved factors, distance and any required occupancy."));
      } else {
        const result = checked.data;
        const unit = `kg ${result.gas === "CO2" ? "CO₂" : "CO₂e"} per traveller`;
        const factors = [result.baselineFactor, result.alternativeFactor].filter((f) => f !== null);
        const a = result.input;
        const trip = (value: typeof a.baseline) => `${value.mode ? modeOptions[value.mode] : "Unknown mode"}${value.distanceKm !== null ? `, ${value.distanceKm} km one way` : ""}${value.occupancy !== null && (value === a.baseline ? result.baselineFactor : result.alternativeFactor)?.distanceBasis === "vehicle-km" ? `, ${value.occupancy} ${value.occupancy === 1 ? "occupant" : "occupants"} including the driver` : ""}`;
        cards.push(item("approved-impact", differenceLabel(result.difference),
          `${impactPrimary(Math.abs(result.difference), result.period)} ${unit} · ${projections[result.period]} · ${result.boundary === "direct" ? "Direct tailpipe" : result.boundary}. Baseline ${impactValue(result.baseline)} ${unit}; with replacement ${impactValue(result.scenarioTotal)} ${unit}. ${a.replacement}% of journeys replaced. Baseline: ${trip(a.baseline)}. Alternative: ${trip(a.alternative)}. ${factors.length ? "Historical factors: " + factors.map((f) => `${f.label} (${f.publicationYear})`).join(", ") + "." : ""}`,
          Array.from(new Map(factors.map((f) => [f.id, { id: f.id, label: `${f.organization} · ${f.label} · ${f.publicationYear}`, href: f.url }])).values())));
      }
      cards.push(impactLimit);
      break;
    }
    case "proxy": cards.push(proxy, timing); routes = ["impact"]; break;
    case "stale": cards.push(stale, timing); break;
    case "limits": cards.push(timing, indoorLimit, travelLimit); routes = ["dashboard", "indoor", "impact"]; break;
    case "medical":
      state = "safety"; cards.push(item("medical-boundary", "Get individualized medical advice", "AirWise explains environmental information. For symptoms or treatment questions, contact a qualified health professional. For severe breathing difficulty or immediate danger, call 112 in India.", ref("emergency"))); break;
    default:
      state = "unsupported"; cards.push(item("unsupported-topic", "Choose a supported environmental topic",
        "I can explain outdoor data, approved plans, household actions, travel comparisons and impact estimates. Choose one of the supported questions."));
      routes = ["assistant", "dashboard", "plan", "impact"];
  }
  if (demo && cards.length < 8) {
    cards.push(item("demo-scope", "Demonstration scope", "This synthetic example uses approved public explanations."));
  }
  return { id: demo ? `synthetic-v1-${intent}` : `local-v1-${intent}`, intent, state, cards,
    required: cards.filter(({ id }) => id !== "demo-scope" && id !== "pm-reading").map(({ id }) => id), routes, demo };
}
