import React from 'react';
import { Link } from 'react-router-dom';
import { PrimaryButton } from '../../../../components/ui';
import { SIGN_IN_ASSETS } from '../../constants';
import PhotoCollage from '../PhotoCollage';
import './styles.css';

export type LandingHeroProps = {
  onSignUp: () => void;
  onLogIn: () => void;
};

function LandingHero({ onSignUp, onLogIn }: LandingHeroProps) {
  return (
    <section className="pp-sign-in-landing" aria-label="Welcome">
      <div className="pp-sign-in-landing__visual">
        <PhotoCollage />
        <img
          src={SIGN_IN_ASSETS.houseMark}
          alt=""
          className="pp-sign-in-landing__house"
          width={38}
          height={35}
        />
      </div>

      <div className="pp-sign-in-landing__copy">
        <h1 className="pp-sign-in__title pp-sign-in-landing__headline">
          Find people worth
          <br />
          coming home to
        </h1>

        <PrimaryButton type="button" variant="primary" fullWidth onClick={onSignUp}>
          Sign Up
        </PrimaryButton>

        <button type="button" className="pp-sign-in-landing__login" onClick={onLogIn}>
          Log In
        </button>

        <p className="pp-sign-in__legal pp-sign-in-landing__legal">
          By signing up, you are agreeing to our{' '}
          <Link to="/terms" className="pp-sign-in__legal-link">
            terms and conditions
          </Link>{' '}
          and acknowledge to our{' '}
          <Link to="/terms" className="pp-sign-in__legal-link">
            privacy policy
          </Link>
        </p>
      </div>
    </section>
  );
}

export default LandingHero;
