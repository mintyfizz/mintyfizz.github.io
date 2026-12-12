// Case studies keyed by project id. Shared by CaseStudy.jsx and the content tests,
// so a project that opens a case study can never point at a missing one.
import trade from './trade.js';
import readiness from './readiness.js';
import nature from './nature.js';
import logistics from './logistics.js';

const caseStudies = {
  'cemac-ecowas-aes-trade-observatory': trade,
  'cemac-data-observatory': readiness,
  'pharmaceutical-logistics-platform': logistics,
  NatuurSpotter: nature,
};

export default caseStudies;
