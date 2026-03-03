import { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { RouteData } from '../services/routeService';

interface RouteStorageData {
  userId: string;
  routeType: string;
  travelMode: string;
  startLocation: string;
  endLocation: string;
  routeData: RouteData;
}

export const useRouteStorage = () => {
  const saveRoute = useCallback(async ({
    userId,
    routeType,
    travelMode,
    startLocation,
    endLocation,
    routeData
  }: RouteStorageData) => {
    try {
      // Save route to database
      const { error: routeError } = await supabase
        .from('routes')
        .insert({
          user_id: userId,
          type: routeType,
          travel_mode: travelMode,
          start_location: startLocation,
          end_location: endLocation,
          distance: routeData.distance / 1000, // Convert to km
          carbon_saved: routeData.co2Saved
        });

      if (routeError) throw routeError;

      // Update user profile stats
      const distanceKm = routeData.distance / 1000;
      const isEcoFriendly = travelMode === 'WALKING' || travelMode === 'CYCLING';
      
      const { data: currentProfile, error: fetchError } = await supabase
        .from('profiles')
        .select('total_miles, eco_miles, carbon_saved, experience, level')
        .eq('id', userId)
        .single();

      if (fetchError) throw fetchError;

      const newTotalMiles = currentProfile.total_miles + distanceKm;
      const newEcoMiles = currentProfile.eco_miles + (isEcoFriendly ? distanceKm : 0);
      const newCarbonSaved = currentProfile.carbon_saved + routeData.co2Saved;
      
      // Calculate experience points (10 XP per km, bonus for eco-friendly)
      const baseXP = Math.round(distanceKm * 10);
      const ecoBonus = isEcoFriendly ? Math.round(distanceKm * 5) : 0;
      const newExperience = currentProfile.experience + baseXP + ecoBonus;
      
      // Calculate level (every 1000 XP = 1 level)
      const newLevel = Math.floor(newExperience / 1000) + 1;

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          total_miles: newTotalMiles,
          eco_miles: newEcoMiles,
          carbon_saved: newCarbonSaved,
          experience: newExperience,
          level: newLevel,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (updateError) throw updateError;

      return {
        success: true,
        stats: {
          totalMiles: newTotalMiles,
          ecoMiles: newEcoMiles,
          carbonSaved: newCarbonSaved,
          experience: newExperience,
          level: newLevel
        }
      };
    } catch (error) {
      console.error('Error saving route:', error);
      return { success: false, error };
    }
  }, []);

  return { saveRoute };
};