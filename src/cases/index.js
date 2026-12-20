// Case studies keyed by project id. Shared by CaseStudy.jsx and the content tests,
// so a project that opens a case study can't ship without one.
import trade from './trade.js';
import readiness from './readiness.js';
import nature from './nature.js';
import logistics from './logistics.js';

const cases = {
  'cemac-ecowas-aes-trade-observatory': trade,
  'cemac-data-observatory': readiness,
  'pharmaceutical-logistics-platform': logistics,
  NatuurSpotter: nature,
};

export default cases;
