import { guidance } from "./planner-guidance";
import type { EvidenceId } from "./phase6-sources";
import type { Transport } from "@/lib/profile/model";

export const alternativesVersion = 1;
type AlternativeEntry = {
  title: string;
  group: "commute" | "errands" | "vehicle" | "household" | "community";
  mode?: Transport["mode"];
  cost: "free" | "check";
  priority: number;
  conditions: string;
  emissions: string;
  exposure: string;
  convenience: string;
  unknowns: string;
  evidence: readonly EvidenceId[];
};
export const sustainableGuidance = {
  transit: { title: "Check a public transport option", group: "commute", mode: "public", cost: "check", priority: 10,
    conditions: "Confirm access, a suitable fare, and arrival for fixed commitments. Compare it only if it can replace the usual trip.",
    emissions: "May reduce per-person vehicle emissions if it replaces a private trip. Vehicle type and occupancy matter.",
    exposure: "Walking to stops and waiting near traffic may increase outdoor exposure. AirWise has no route-level comparison.",
    convenience: "Check transfers, waiting, accessibility and the full travel time.", unknowns: "Route, service frequency, fare, vehicle, occupancy and exposure.",
    evidence: ["transport", "mobility"] },
  carpool: { title: "Check a shared ride", group: "commute", mode: "shared", cost: "check", priority: 12,
    conditions: "Confirm a real shared trip, cost, access and arrival time. Keep fixed commitments as entered.",
    emissions: "May reduce vehicle travel per person if a shared trip replaces separate trips.",
    exposure: "Pickup locations, waiting and cabin conditions affect exposure.", convenience: "Pickup and return plans may require coordination.",
    unknowns: "Availability, occupancy, vehicle, detours and cost.", evidence: ["transport", "mobility"] },
  remote: { title: "Use permitted remote participation", group: "commute", mode: "remote", cost: "free", priority: 8,
    conditions: "Use only for a trip you can skip with explicit permission and the equipment you already have.",
    emissions: "Avoids the vehicle trip it replaces. The total environmental footprint remains unknown.",
    exposure: "Avoids exposure along that trip. Indoor exposure remains unknown.",
    convenience: "Check participation requirements and that the remote setup works.", unknowns: "Total footprint and indoor conditions.", evidence: [] },
  walk: { title: "Compare walking for an accessible trip", group: "commute", mode: "walk", cost: "free", priority: 40,
    conditions: "Check route, distance, access, outdoor exertion and reliable local observations before choosing. Keep the existing trip if unsuitable.",
    emissions: "Walking has no direct vehicle tailpipe emissions.", exposure: "Adds outdoor time and exertion. Regional data cannot establish a suitable route or hour.",
    convenience: "Allow for travel time and any mobility or load requirements.", unknowns: "Route safety, local exposure, duration and accessibility.", evidence: ["mobility"] },
  cycle: { title: "Compare cycling with a suitable route", group: "commute", mode: "cycle", cost: "free", priority: 42,
    conditions: "Use only an existing suitable bicycle and confirm route access, traffic safety, distance and local conditions.",
    emissions: "Cycling has no direct vehicle tailpipe emissions.", exposure: "Adds outdoor exertion and exposure can vary with traffic and conditions.",
    convenience: "Check storage, route safety and whether you can carry what you need.", unknowns: "Equipment, infrastructure, time and exposure.", evidence: ["mobility"] },
  errands: { title: guidance["combine-errands"].title, group: "errands", cost: "free", priority: 22,
    conditions: guidance["combine-errands"].condition, emissions: "Fewer separate vehicle journeys may mean less unnecessary vehicle travel.",
    exposure: "Outdoor time can change in either direction depending on the combined trip.", convenience: "Check that stops genuinely fit together.",
    unknowns: "Destinations, modes, travel time and trip overlap.", evidence: ["transport"] },
  delivery: { title: "Compare an existing delivery option", group: "errands", cost: "check", priority: 29,
    conditions: "Use only if you already have access, the item is nonessential, and the fee and timing work for you.",
    emissions: "Delivery shifts travel elsewhere. The net emissions effect is unknown.",
    exposure: "May avoid the personal trip. It does not establish a net population exposure benefit.",
    convenience: "Availability, packaging or delivery timing may affect the choice.", unknowns: "Delivery routing, vehicle, packaging and costs.", evidence: [] },
  idle: { title: guidance["avoid-idling"].title, group: "vehicle", cost: "free", priority: 20,
    conditions: guidance["avoid-idling"].condition, emissions: "Avoids unnecessary exhaust while the vehicle is parked.",
    exposure: "May reduce exhaust near the vehicle. Personal exposure remains unmeasured.", convenience: "Keep the same trip and schedule.",
    unknowns: "Actual idling time, engine and local conditions.", evidence: ["transport"] },
  maintenance: { title: "Follow your vehicle maintenance schedule", group: "vehicle", cost: "check", priority: 45,
    conditions: "Follow the vehicle manufacturer’s guidance and budget for work that is actually due.",
    emissions: "Proper maintenance can prevent avoidable pollution from poorly maintained vehicles.",
    exposure: "No personal exposure comparison is available.", convenience: "Check service requirements and downtime.",
    unknowns: "Vehicle condition, cost and effect on actual emissions.", evidence: ["transport"] },
  "less-smoke": { title: "Skip optional indoor smoke", group: "household", cost: "free", priority: 21,
    conditions: guidance["avoid-optional-smoke"].condition, emissions: "Avoids adding smoke from an optional source.",
    exposure: "May reduce exposure to that source. Indoor concentrations remain unmeasured.", convenience: "Choose a smoke-free option that fits your household.",
    unknowns: "Other indoor sources and actual exposure.", evidence: ["who"] },
  "cleaner-fuel": { title: "Explore a feasible cleaner cooking option", group: "household", cost: "check", priority: 48,
    conditions: "Confirm infrastructure, safe installation, ongoing costs and a suitable replacement for solid fuel.",
    emissions: "Cleaner cooking may reduce combustion pollution. Net greenhouse gas changes depend on fuel and supply.",
    exposure: "May reduce exposure to combustion sources. Cooking particles can still occur.", convenience: "Supply, appliance compatibility and maintenance may change.",
    unknowns: "Fuel supply, lifetime cost and measured kitchen conditions.", evidence: ["cooking"] },
  disposal: { title: "Choose collection over open burning", group: "community", cost: "free", priority: 25,
    conditions: "Check your municipality’s waste collection instructions.",
    emissions: "Avoids adding smoke from burning waste.", exposure: "Avoids proximity to a potential local smoke source. No exposure change is estimated.",
    convenience: "Check local pickup and sorting requirements.", unknowns: "Local availability and collection arrangements.", evidence: ["waste"] },
  reporting: { title: "Check official resources for a pollution concern", group: "community", cost: "free", priority: 55,
    conditions: "Check CPCB or your municipality for the correct channel and remit.",
    emissions: "Reporting is a civic action. The effect on emissions is unknown.", exposure: "AirWise cannot verify the source or any exposure change.",
    convenience: "Reporting options depend on location and the concern.", unknowns: "Jurisdiction, follow-up and outcome.", evidence: ["cpcb"] },
} as const satisfies Record<string, AlternativeEntry>;
export type AlternativeId = keyof typeof sustainableGuidance;
export const alternativeIds = Object.keys(sustainableGuidance) as [AlternativeId, ...AlternativeId[]];
