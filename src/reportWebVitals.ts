/**
 * @fileoverview Lazy-loaded Web Vitals reporting.
 */

import type { ReportHandler } from 'web-vitals';

/**
 * Reports CLS, FID, FCP, LCP and TTFB to a callback, loading `web-vitals` only when one is given.
 * @param onPerfEntry - Callback receiving each metric.
 */
const reportWebVitals = (onPerfEntry?: ReportHandler) => {
  if (onPerfEntry && onPerfEntry instanceof Function) {
    import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
      getCLS(onPerfEntry);
      getFID(onPerfEntry);
      getFCP(onPerfEntry);
      getLCP(onPerfEntry);
      getTTFB(onPerfEntry);
    });
  }
};

export default reportWebVitals;
