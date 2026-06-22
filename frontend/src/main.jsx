import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// ─── Global GPS Override Interception ───────────────────────────────────────
if (typeof navigator !== 'undefined' && navigator.geolocation) {
  const nativeGetCurrentPosition = navigator.geolocation.getCurrentPosition;
  navigator.geolocation.getCurrentPosition = function(success, error, options) {
    const override = localStorage.getItem('gps_location_override');
    if (override) {
      try {
        const { lat, lng } = JSON.parse(override);
        const mockPosition = {
          coords: {
            latitude: lat,
            longitude: lng,
            accuracy: 10,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null
          },
          timestamp: Date.now()
        };
        setTimeout(() => success(mockPosition), 50);
        return;
      } catch (e) {
        console.error('Failed to parse gps_location_override', e);
      }
    }
    nativeGetCurrentPosition.call(navigator.geolocation, success, error, options);
  };
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
