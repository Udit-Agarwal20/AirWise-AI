import type { EvidenceId } from "./phase6-sources";

export const indoorGuidanceVersion = 1;
export const costLabels = { free: "No additional purchase", low: "Low-cost supplies", equipment: "Equipment or professional service" } as const;
export const categoryLabels = { source: "Source control", cooking: "Cooking", exhaust: "Source exhaust",
  ventilation: "Ventilation", filtration: "Filtration", cleaning: "Cleaning and maintenance", equipment: "Equipment options" } as const;
export type IndoorEntry = {
  category: keyof typeof categoryLabels;
  cost: keyof typeof costLabels;
  priority: number;
  title: string;
  action: string;
  condition: string;
  equipment: string;
  benefit: string;
  limits: string;
  evidence: readonly EvidenceId[];
};

export const indoorGuidance = {
  smoke: { category: "source", cost: "free", priority: 10, title: "Keep indoor spaces smoke-free",
    action: "Agree on a smoke-free indoor space with household members and visitors.",
    condition: "You reported indoor smoking exposure.", equipment: "None", benefit: "Avoids adding tobacco smoke indoors.",
    limits: "Ventilation and air cleaners cannot make indoor smoking harmless.", evidence: ["maintenance"] },
  fragrance: { category: "source", cost: "free", priority: 12, title: "Reduce optional incense and candle smoke",
    action: "Consider a smoke-free option when it fits your preferences or traditions.",
    condition: "You reported optional incense or candles.", equipment: "None", benefit: "Avoids an additional indoor particle source.",
    limits: "This does not identify the largest source of pollution in your home.", evidence: ["who"] },
  heating: { category: "source", cost: "free", priority: 11, title: "Avoid unsafe indoor combustion",
    action: "Keep charcoal out of indoor spaces and use a stove or oven only for its intended purpose. Have fuel-burning equipment checked by a qualified technician when needed.",
    condition: "You reported smoke-generating heating.", equipment: "None for the avoidance step", benefit: "Avoids preventable combustion pollutants.",
    limits: "Keep required ventilation working. For an alarm or suspected danger, use emergency guidance.", evidence: ["maintenance", "co"] },
  waste: { category: "source", cost: "free", priority: 13, title: "Use local waste collection instead of burning",
    action: "Check your municipality’s collection instructions and use its appropriate service.",
    condition: "You reported open waste burning.", equipment: "None for the guidance", benefit: "Avoids adding smoke from open burning.",
    limits: "Collection options and any fees vary. AirWise does not verify your collection service.", evidence: ["waste"] },
  solid: { category: "cooking", cost: "free", priority: 15, title: "Reduce smoke from solid-fuel cooking",
    action: "Use the appliance as directed and keep necessary combustion ventilation clear. Arrange a qualified inspection if smoke repeatedly enters living spaces.",
    condition: "Your profile lists solid fuel or mixed cooking methods. Check whether solid fuel is actually used.", equipment: "Existing cooking setup",
    benefit: "Addresses a potential source of household smoke.", limits: "Avoid modifying stoves or vents. Fuel availability and costs vary.", evidence: ["cooking", "maintenance"] },
  gas: { category: "cooking", cost: "free", priority: 17, title: "Use gas cooking equipment as directed",
    action: "Follow the manufacturer’s operating and maintenance instructions. Use a qualified technician for concerns about the appliance or connection.",
    condition: "Your profile lists gas cooking.", equipment: "Existing gas appliance", benefit: "Supports control of combustion pollution at its source.",
    limits: "Cooking itself can also release particles. Suspected gas leaks require emergency action.", evidence: ["cooking", "maintenance"] },
  electric: { category: "cooking", cost: "free", priority: 18, title: "Limit smoke while cooking with electricity",
    action: "Avoid unnecessary overheating and visible cooking smoke when practical.",
    condition: "Your profile lists electric or induction cooking.", equipment: "Existing cooking setup", benefit: "Addresses particles produced by cooking.",
    limits: "Electric cooking avoids fuel combustion at the stove, but cooking can still release particles.", evidence: ["cooking", "maintenance"] },
  exhaust: { category: "exhaust", cost: "free", priority: 25, title: "Use your outdoor-vented kitchen exhaust",
    action: "Use the existing exhaust during cooking according to its instructions.",
    condition: "You confirmed the kitchen exhaust vents outdoors. Use it only when functioning and appropriate for the appliance.", equipment: "Confirmed outdoor-vented kitchen exhaust",
    benefit: "Can capture cooking pollution near its source.", limits: "A recirculating unit is different. Keep required combustion air and ventilation available.", evidence: ["indoor", "maintenance"] },
  ventilation: { category: "ventilation", cost: "free", priority: 35, title: "Check local conditions before changing ventilation",
    action: "Keep required vents clear. When considering optional window ventilation, check nearby observations and official advisories.",
    condition: "Outdoor air can carry pollution inside, while inadequate airflow can allow indoor sources to accumulate.", equipment: "Use only your existing safe ventilation options",
    benefit: "Helps weigh outdoor infiltration and indoor source buildup.", limits: "Regional outdoor AQI cannot establish indoor air quality or a window-opening time.", evidence: ["indoor", "who", "cpcb"] },
  particles: { category: "filtration", cost: "free", priority: 42, title: "Use verified particle filtration as a supplement",
    action: "Check room suitability and follow the manufacturer’s safety and operating instructions for your existing mechanical particle filter.",
    condition: "You confirmed a mechanical particle filter. Check room sizing and whether the unit intentionally emits ozone.", equipment: "Confirmed mechanical particle filter",
    benefit: "Mechanical filters, including HEPA, remove particles from air passing through them.", limits: "Particle filters do not remove all pollutants or reliably remove gases. Avoid devices that intentionally generate ozone.", evidence: ["filters"] },
  "purifier-check": { category: "filtration", cost: "free", priority: 45, title: "Check what your purifier is designed to do",
    action: "Check its manual for filter type, room suitability, maintenance and any ozone-generating feature.",
    condition: "Your profile confirms a purifier. Its type is unverified or marked as another type.", equipment: "Existing purifier and its documentation",
    benefit: "Clarifies the equipment’s role before you rely on it.", limits: "Avoid intentional ozone generation. This check does not establish what is in the room air.", evidence: ["filters"] },
  "filter-care": { category: "cleaning", cost: "free", priority: 52, title: "Check your filter maintenance instructions",
    action: "Check the condition and fit of the filter and follow the manufacturer’s service and replacement guidance.",
    condition: "A purifier is confirmed and filter maintenance has not been confirmed current.", equipment: "Existing purifier and instructions",
    benefit: "Helps maintain intended airflow and operation.", limits: "Replacement price and interval are unknown. A replacement is a separate decision.", evidence: ["filters"] },
  dust: { category: "cleaning", cost: "free", priority: 50, title: "Lift dust without stirring it up",
    action: "Use a damp cloth you already have on surfaces that tolerate moisture. Follow equipment instructions if vacuuming.",
    condition: "You reported dust-generating activities.", equipment: "Existing suitable cloth and water",
    benefit: "Can reduce dust resuspension during cleaning.", limits: "Follow surface and electrical safety instructions. Do not mix cleaning products.", evidence: ["maintenance"] },
  moisture: { category: "cleaning", cost: "low", priority: 53, title: "Address the source of visible dampness",
    action: "Report or address a moisture source promptly. Arrange a qualified building assessment for substantial, recurring or structural problems.",
    condition: "You reported visible dampness.", equipment: "Supplies only if suitable for a minor issue",
    benefit: "Moisture control helps limit conditions that support mold growth.", limits: "This does not identify mold, diagnose illness or prescribe a remediation procedure.", evidence: ["maintenance"] },
  "moisture-report": { category: "source", cost: "free", priority: 20, title: "Report a recurring moisture problem",
    action: "Tell the property manager or owner where dampness appears and ask about the moisture source.",
    condition: "You reported visible dampness.", equipment: "None for reporting", benefit: "Helps address moisture at its source.",
    limits: "Substantial or structural problems require appropriate professional assessment.", evidence: ["maintenance"] },
  "filter-option": { category: "equipment", cost: "equipment", priority: 70, title: "Compare room-sized mechanical particle filtration",
    action: "If a purchase is feasible, compare room sizing, particle Clean Air Delivery Rate (CADR), filter availability and maintenance.",
    condition: "You reported no purifier and confirmed that equipment purchases can be considered.", equipment: "Optional portable mechanical particle filter",
    benefit: "CADR describes the supply of filtered air for particles under test conditions.",
    limits: "Avoid ozone-generating devices. CADR does not establish household performance, gas removal or a health outcome.", evidence: ["filters"] },
  "cleaner-cooking": { category: "equipment", cost: "equipment", priority: 75, title: "Explore cleaner cooking if feasible",
    action: "Check suitable cleaner fuel or electric options, reliable supply, upfront and ongoing costs, and qualified installation requirements.",
    condition: "Solid fuel is listed and equipment purchases can be considered.", equipment: "Suitable equipment and infrastructure",
    benefit: "May reduce pollution from fuel combustion when it replaces a more polluting method.",
    limits: "Cooking particles can still occur. Never change a gas connection or appliance yourself.", evidence: ["cooking"] },
} as const satisfies Record<string, IndoorEntry>;

export type IndoorId = keyof typeof indoorGuidance;
export const indoorIds = Object.keys(indoorGuidance) as [IndoorId, ...IndoorId[]];
