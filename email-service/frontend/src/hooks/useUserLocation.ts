import { useState, useEffect } from 'react';

export interface UserLocation {
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  region: string | null;
  country: string | null;
  timezone: string;
  ip: string | null;
  source: 'gps' | 'timezone' | 'ip' | null;
}

// Get timezone from browser
const getBrowserTimezone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
};

// Get city/region from timezone (e.g., "America/New_York" -> "New York")
const getCityFromTimezone = (tz: string): string => {
  const parts = tz.split('/');
  if (parts.length >= 2) {
    return parts[parts.length - 1].replace(/_/g, ' ');
  }
  return tz;
};

// Get region from timezone
const getRegionFromTimezone = (tz: string): string => {
  const parts = tz.split('/');
  if (parts.length >= 1) {
    return parts[0].replace(/_/g, ' ');
  }
  return '';
};

export const useUserLocation = () => {
  const [location, setLocation] = useState<UserLocation>({
    latitude: null,
    longitude: null,
    city: null,
    region: null,
    country: null,
    timezone: getBrowserTimezone(),
    ip: null,
    source: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        setLoading(true);
        const browserTz = getBrowserTimezone();
        const city = getCityFromTimezone(browserTz);
        const region = getRegionFromTimezone(browserTz);

        // Start with timezone-based location (always works)
        setLocation({
          latitude: null,
          longitude: null,
          city: city,
          region: region,
          country: null,
          timezone: browserTz,
          ip: null,
          source: 'timezone',
        });

        // Try to get more accurate location from GPS
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              setLocation((prev) => ({
                ...prev,
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                source: 'gps',
              }));
              
              // Try to reverse geocode using a public API
              try {
                const response = await fetch(
                  `https://nominatim.openstreetmap.org/reverse?lat=${position.coords.latitude}&lon=${position.coords.longitude}&format=json`,
                  { headers: { 'User-Agent': 'EmailFlow/1.0' } }
                );
                if (response.ok) {
                  const data = await response.json();
                  setLocation((prev) => ({
                    ...prev,
                    city: data.address?.city || data.address?.town || data.address?.village || prev.city,
                    region: data.address?.state || prev.region,
                    country: data.address?.country || prev.country,
                  }));
                }
              } catch {
                // Reverse geocoding failed, keep GPS coords with timezone-based city
              }
              setLoading(false);
            },
            () => {
              // GPS failed, stick with timezone-based location
              setLoading(false);
            },
            { timeout: 5000, maximumAge: 300000 }
          );
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching location:', err);
        // Even on error, we have timezone-based location
        setError('Using timezone-based location.');
        setLoading(false);
      }
    };

    fetchLocation();
  }, []);

  return { location, loading, error };
};
