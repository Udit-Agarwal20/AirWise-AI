# AirWise AI

AirWise AI helps urban residents decide what to change in a day shaped by air pollution. A regional air-quality reading can explain part of a winter pollution episode. Commuters, students and households still have to decide what to do about fixed commitments, cooking, exercise and available transport.

A guest can choose one of 17 supported Indian cities, save a weekly routine in their browser, and generate a plan that leaves fixed commitments intact. Optional suggestions cite their basis and identify when the evidence is limited. If current outdoor data is unavailable, the app communicates the outage and keeps routine and general guidance available.

The indoor workspace prioritizes source control and uses information households choose to provide about cooking, ventilation and filtration. Sustainable Choices compares options against constraints and reported availability. Impact exposes assumptions such as distance, occupancy, journey direction and the fraction of trips replaced. Its transport estimates use cited historical Indian CO₂ factors. Its separate outdoor PM2.5 concentration-time calculation describes one hypothetical component.

The public Assistant explains approved data and rules. It works without an external AI credential. A separate private Gemini adapter has passed mocked transport tests. A live Gemini response has yet to be verified.

Guest profile data is stored in the browser. Planning sends the needed routine and preference fields to the same-origin service for transient calculation. The isolated demo uses a synthetic Delhi persona and runs the planning engine locally. The application was developed with Codex. See the [project links and submission status](PROJECT_LINKS.md) for publication and eligibility.
