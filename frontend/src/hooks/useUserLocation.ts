import { useState, useEffect } from 'react';
import axios from 'axios';

export interface UserLocation {
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  region: string | null;
  country: string | null;
  timezone: string | null;
  ip: string | null;
  source: 'gps' | 'ipapi' | null;
}

export const useUserLocation = () => {
  const [location, setLocation] = useState<UserLocation>({
    latitude: null,
    longitude: null,
    city: null,
    region: null,
    country: null,
    timezone: null,
    ip: null,
    source: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        setLoading(true);

        // Try getting IP info first as it's faster and less intrusive
        // This satisfies the "ipapi" requirement
        const ipResponse = await axios.get('https://ipapi.co/json/');
        const ipData = ipResponse.data;

        // Initial location from IP
        setLocation({
          latitude: ipData.latitude,
          longitude: ipData.longitude,
          city: ipData.city,
          region: ipData.region,
          country: ipData.country_name,
          timezone: ipData.timezone,
          ip: ipData.ip,
          source: 'ipapi',
        });

        // Try to upgrade to GPS accuracy
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setLocation((prev) => ({
                ...prev,
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                source: 'gps',
              }));
              setLoading(false);
            },
            (geoError) => {
              // If GPS fails, we stick with IP location
              console.warn('Geolocation access denied or failed, using IP location.');
              setLoading(false);
            }
          );
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching location:', err);
        setError('Failed to determine location.');
        setLoading(false);
      }
    };

    fetchLocation();
  }, []);

  return { location, loading, error };
};
