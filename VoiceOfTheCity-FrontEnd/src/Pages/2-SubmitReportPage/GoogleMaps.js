// googleMaps.js
//
// Two jobs for this app:
//   1. Address search — let the user type an address and turn it into lat/lng.
//   2. Reverse geocoding — turn GPS coordinates into a human-readable address.
//
// Note: Google's older `google.maps.places.Autocomplete` widget is no longer
// available to new API keys created after March 2025 — Google now points
// everyone to `PlaceAutocompleteElement` instead, so that's what this uses.
// It's a custom element Google renders itself (its own input + dropdown),
// not a wrapper around a plain <input>.

import { GOOGLE_MAPS_API_KEY } from '../../../../Configuration/Configuration.js';

let loadPromise = null;

export function loadGoogleMaps() {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&loading=async`;
    script.async = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = () => reject(new Error('Could not load Google Maps.'));
    document.head.appendChild(script);
  });

  return loadPromise;
}

// Creates the address-search element. Caller appends it into the DOM and
// listens for the 'gmp-select' event.
export async function createAddressAutocompleteElement() {
  await loadGoogleMaps();
  const { PlaceAutocompleteElement } = await window.google.maps.importLibrary('places');
  return new PlaceAutocompleteElement();
}

// Resolves a selected prediction (from the 'gmp-select' event) into
// { lat, lng, address }.
export async function resolvePlacePrediction(placePrediction) {
  const place = placePrediction.toPlace();
  await place.fetchFields({ fields: ['formattedAddress', 'location'] });
  return {
    lat: place.location.lat(),
    lng: place.location.lng(),
    address: place.formattedAddress,
  };
}

// Turns GPS coordinates into a readable address. Returns null (rather than
// throwing) on failure — the report can still be filed with just lat/lng.
export async function reverseGeocode(lat, lng) {
  await loadGoogleMaps();
  return new Promise((resolve) => {
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === 'OK' && results[0]) {
        resolve(results[0].formatted_address);
      } else {
        resolve(null);
      }
    });
  });
}