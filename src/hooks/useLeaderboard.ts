import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { LeaderboardEntry } from '../types';

export const useLeaderboard = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, avatar_url, eco_miles')
        .order('eco_miles', { ascending: false })
        .limit(10);

      if (error) throw error;

      const leaderboardData: LeaderboardEntry[] = data?.map((profile, index) => ({
        id: profile.id,
        name: profile.name || 'Anonymous',
        avatar: profile.avatar_url || profile.name?.charAt(0) || '?',
        ecoMiles: profile.eco_miles,
        rank: index + 1
      })) || [];

      setLeaderboard(leaderboardData);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  return { leaderboard, loading, refreshLeaderboard: fetchLeaderboard };
};