export const evidenceReview = "2026-11-29";
export const evidence = {
  who: { organization: "WHO", title: "Personal interventions and air pollution", region: "Global", url: "https://www.who.int/news-room/questions-and-answers/item/air-pollution-personal-interventions-and-risk-communication" },
  cooking: { organization: "WHO", title: "Household air pollution", region: "Global", url: "https://www.who.int/health-topics/household-air-pollution" },
  indoor: { organization: "US EPA", title: "Improving indoor air quality", region: "US technical guidance", url: "https://www.epa.gov/indoor-air-quality-iaq/improving-indoor-air-quality" },
  maintenance: { organization: "US EPA", title: "Improving your indoor environment", region: "US technical guidance", url: "https://www.epa.gov/indoor-air-quality-iaq/improving-your-indoor-environment" },
  filters: { organization: "US EPA", title: "Guide to air cleaners in the home", region: "US technical guidance", url: "https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home" },
  transport: { organization: "US EPA", title: "Reducing pollution from vehicles", region: "US technical guidance", url: "https://www.epa.gov/transportation-air-pollution-and-climate-change/what-you-can-do-reduce-pollution-vehicles-and" },
  mobility: { organization: "WHO Europe", title: "Personal actions and air pollution exposure", region: "European evidence review", url: "https://www.who.int/europe/publications/i/item/WHO-EURO-2024-9115-48887-72806" },
  waste: { organization: "Government of India", title: "Solid Waste Management Rules, 2026", region: "India", url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219676" },
  cpcb: { organization: "CPCB", title: "National AQI monitoring", region: "India", url: "https://airquality.cpcb.gov.in/AQI_India/" },
  caqm: { organization: "CAQM", title: "Delhi-NCR advisories", region: "Delhi-NCR and adjoining areas", url: "https://caqm.nic.in/" },
  emergency: { organization: "Ministry of Home Affairs", title: "India Emergency Response Support System", region: "India", url: "https://www.mha.gov.in/emergency-response-support-system-erss" },
  gas: { organization: "IndianOil", title: "Gas emergency guidance", region: "India", url: "https://iocl.com/General%20Guidelines%20During%20Emergency" },
  co: { organization: "US CPSC", title: "Carbon monoxide alarm response", region: "US technical safety guidance", url: "https://www.cpsc.gov/safety-education/safety-guides/carbon-monoxide/carbon-monoxide-fact-sheet" },
} as const;
export type EvidenceId = keyof typeof evidence;
