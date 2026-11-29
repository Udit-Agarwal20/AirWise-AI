export const emergencyLabels = { gas: "Suspected gas leak", co: "Carbon monoxide alarm", fire: "Smoke or fire",
  combustion: "Other immediate combustion danger" } as const;
export type Emergency = keyof typeof emergencyLabels;
export const emergencyInstruction = "Leave the affected area immediately if you can do so safely. From a safe location, call 112 in India. Follow responders’ instructions and wait for clearance before re-entering.";
export const gasInstruction = "Avoid flames and operating electrical switches in the affected area. Once safely outside, the IndianOil LPG emergency helpline is 1906.";
