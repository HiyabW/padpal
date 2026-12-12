/**
 * @fileoverview Neighborhood step backed by the shared neighborhood picker.
 */

import React from 'react';
import NeighborhoodPicker from '../../../location/NeighborhoodPicker';
import type { Neighborhood } from '../../../location/snap';
import './steps.css';

export type CityStepProps = {
  neighborhoodId?: string;
  onChange: (neighborhood: Neighborhood | null) => void;
};

/**
 * Neighborhood picker for onboarding.
 * @param props - neighborhoodId and onChange.
 * @returns The step body.
 */
function CityStep({ neighborhoodId, onChange }: CityStepProps) {
  return (
    <div className="pp-onboarding-step pp-onboarding-step--city">
      <NeighborhoodPicker neighborhoodId={neighborhoodId} onChange={onChange} />
    </div>
  );
}

export default CityStep;
