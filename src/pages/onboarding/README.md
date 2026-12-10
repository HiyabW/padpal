# Slim onboarding (KAN-10 / KAN-11)

Replaces the legacy 16-step MUI survey for new signups.

## Flow

1. `@username` (uniqueness checked)  
2. Phone  
3. Birthday → age  
4. Age preferences (range)  
5. Gender  
6. Gender preferences  
7. City (+ Locate me)  
8. Budget (range)  

Lifestyle fields stay in Settings / edit profile.

## Visual

Mockups on [KAN-11](https://padpal.atlassian.net/browse/KAN-11):

- `onboarding-birthday.png`
- `onboarding-gender.png`
- `onboarding-location.png`

Shared chrome: black background, thin progress bar, back chevron, next FAB, pill controls. No AppShell / BottomNav.

City map: default Los Angeles uses a bundled chrome-free mosaic (`public/onboarding/map-los-angeles.jpg`). Other cities forward-geocode via Nominatim and show a cropped OSM embed (zoom/attribution scaled out of frame). No map SDK.

## API

- `POST /auth/survey` with slim payload (`src/pages/onboarding/submit.ts`)
- `GET /auth/username/available?username=` — soft-fails if undeployed; submit should still reject duplicates

## Layout

```text
onboarding/
  index.tsx              # step machine + submit
  OnboardingShell.*      # chrome
  steps.ts               # step config + validators
  types.ts / submit.ts
  steps/*                # one component per step kind
```
