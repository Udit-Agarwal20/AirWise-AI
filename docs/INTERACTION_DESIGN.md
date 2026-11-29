# Interaction design

- The desktop dock supplies accessible route names and hover/focus labels. Active state uses `aria-current`. On mobile, the existing five-destination bottom bar remains, with Assistant and Sustainable Choices available in the header.
- Appearance offers System, Light and Dark. A static early bootstrap reads only the validated presentation key. CSS handles OS changes while System is selected. Storage errors leave the current tab usable. Keyboard Escape closes the appearance disclosure and restores focus.
- Landing’s workflow nodes are native buttons with pressed state. Selection changes the explanatory panel and its real workspace link. The SVG connectors show the relationship between features.
- Forecast inspection keeps pollutant and time-range controls, adds a pointer crosshair and allows actual forecast points to be traversed with a native range input. Local timestamps, units, missing observations and the accessible data table remain available.
- The household schematic links to assessment, outdoor context and actions. The layout is illustrative and separate from user-reported equipment. Emergency mode suppresses it and shows the immediate guidance.
- The Impact slider writes through to the same validated draft field as the exact numeric replacement entry. Existing calculation and methodology are authoritative.
- The Assistant uses one composer and reveals grounded responses immediately. Evidence and methodology use native disclosures with visible focus. Existing composer focus handling and urgent override remain in place.
- Motion synchronizes dock selection and animates new headings, onboarding content and dialogue. CSS runs a short decorative contour drawing and button transitions. Motion follows the OS reduced-motion preference and CSS eliminates decorative movement in that mode. There is no persistent animation loop.
