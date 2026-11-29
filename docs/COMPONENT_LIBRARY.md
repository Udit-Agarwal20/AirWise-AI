# Frontend components

| Component | Responsibility |
| --- | --- |
| `AtmosphericFlow` | Original SVG contours, grid and ribbon used in landing, the instrument, setup, account access and the Assistant. Its drawing is decorative. |
| `InteractionMotion` | MotionConfig respects OS reduced motion. Lazy Motion features support the shared dock indicator and the entry primitives. |
| `ThemeToggle` | Shared appearance control for the public header, workspace header and Settings. Writes a presentation-only setting. |
| `PublicNavigation` | Landing section links with the existing unsaved draft guard. |
| `AppShell` | Compact desktop dock, city and account context, topbar, bottom navigation and mobile focus protection. |
| `Workflow` | Five actual product stages with accessible controls and destination links. |
| `AqiInstrument` | Radial categorical presentation of validated outdoor AQI and its existing standard and category. |
| `ForecastChart` | Existing SVG and data table, enhanced with a time inspector and crosshair. |
| `HouseholdSchematic` | Illustration and landmarks that link to actual household guidance sections. |
| `Panel`, `PageHeader`, `Status` | Shared instrument styling, heading hierarchy and visible semantic states. |

Motion 14.14.0 is [MIT-licensed](licenses/Motion-MIT.txt). The runtime is scoped to workspace, setup and account routes. Its React and React DOM peers admit the installed 19.3.1. The Remix peer is optional. The stable SVG chart and its accessible table were retained after evaluating [Recharts](https://recharts.github.io/). Native buttons, range inputs and disclosure behavior covered the interactions without a new [Radix](https://www.radix-ui.com/primitives) runtime. Three.js and additional animation frameworks were unnecessary. [Motion installation](https://motion.dev/docs/react) · [Motion accessibility](https://motion.dev/docs/react-motion-config)
