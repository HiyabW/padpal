/**
 * @fileoverview Decorative circular photo collage for the sign-in landing.
 */

import React from 'react';
import { LANDING_COLLAGE } from '../../constants';
import './styles.css';

/**
 * Collage of the LANDING_COLLAGE photos.
 * @returns The collage.
 */
function PhotoCollage() {
  return (
    <div className="pp-sign-in-collage" aria-hidden="true">
      {LANDING_COLLAGE.map((item, index) => (
        <div
          key={`${item.src}-${item.top}-${item.left}`}
          className={`pp-sign-in-collage__bubble pp-sign-in-collage__bubble--${index}`}
          style={{
            width: `${item.size}%`,
            top: `${item.top}%`,
            left: `${item.left}%`,
            zIndex: item.zIndex,
          }}
        >
          <img src={item.src} alt="" className="pp-sign-in-collage__img" />
          {'showDots' in item && item.showDots ? (
            <div className="pp-sign-in-collage__dots">
              <span className="pp-sign-in-collage__dot pp-sign-in-collage__dot--active" />
              <span className="pp-sign-in-collage__dot" />
              <span className="pp-sign-in-collage__dot" />
              <span className="pp-sign-in-collage__dot" />
              <span className="pp-sign-in-collage__dot" />
              <span className="pp-sign-in-collage__dot" />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default PhotoCollage;
