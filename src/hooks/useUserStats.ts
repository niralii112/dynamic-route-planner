import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Achievement, UserStats } from '../types';

interface UseUserStatsReturn {
  userStats: UserStats | null;
  achievements: Achievement[];
  loading: boolean;
  refreshStats: () => Promise<void>;
  unlockAchievement: (achievementId: string) => Promise<void>;
}

export const useUserStats = (userId: string | null): UseUserStatsReturn => {
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAchievements = async () => {
    try {
      const { data: achievementsData, error: achievementsError } = await supabase
        .from('achievements')
        .select('*')
        .order('required_miles', { ascending: true });

      if (achievementsError) throw achievementsError;

      let userAchievements: string[] = [];
      
      if (userId) {
        const { data: userAchievementsData, error: userAchievementsError } = await supabase
          .from('user_achievements')
          .select('achievement_id')
          .eq('user_id', userId);

        if (userAchievementsError) throw userAchievementsError;
        
        userAchievements = userAchievementsData?.map(ua => ua.achievement_id) || [];
      }

      const achievementsWithStatus = achievementsData?.map(achievement => ({
        ...achievement,
        unlocked: userAchievements.includes(achievement.id)
      })) || [];

      setAchievements(achievementsWithStatus);
      return achievementsWithStatus;
    } catch (error) {
      console.error('Error fetching achievements:', error);
      return [];
    }
  };

  const fetchUserStats = async () => {
    if (!userId) {
      setUserStats(null);
      setLoading(false);
      return;
    }

    try {
      // Fetch user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;

      // Fetch user's routes to calculate rank
      const { data: allProfiles, error: rankError } = await supabase
        .from('profiles')
        .select('id, eco_miles')
        .order('eco_miles', { ascending: false });

      if (rankError) throw rankError;

      const rank = allProfiles?.findIndex(p => p.id === userId) + 1 || 1;

      const achievementsWithStatus = await fetchAchievements();

      const stats: UserStats = {
        totalMiles: profile.total_miles,
        ecoMiles: profile.eco_miles,
        carbonSaved: profile.carbon_saved,
        rank,
        achievements: achievementsWithStatus
      };

      setUserStats(stats);
    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshStats = async () => {
    setLoading(true);
    await fetchUserStats();
  };

  const unlockAchievement = async (achievementId: string) => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('user_achievements')
        .insert({
          user_id: userId,
          achievement_id: achievementId
        });

      if (error && error.code !== '23505') { // Ignore duplicate key error
        throw error;
      }

      // Refresh achievements
      await fetchAchievements();
    } catch (error) {
      console.error('Error unlocking achievement:', error);
    }
  };

  const checkAndUnlockAchievements = async () => {
    if (!userId || !userStats) return;

    for (const achievement of achievements) {
      if (!achievement.unlocked) {
        let shouldUnlock = false;

        // Check different achievement criteria
        if (achievement.name === 'Green Pioneer' && userStats.ecoMiles >= achievement.requiredMiles) {
          shouldUnlock = true;
        } else if (achievement.name === 'Cycle Master' && userStats.ecoMiles >= achievement.requiredMiles) {
          shouldUnlock = true;
        } else if (achievement.name === 'Earth Guardian' && userStats.carbonSaved >= 100) {
          shouldUnlock = true;
        }

        if (shouldUnlock) {
          await unlockAchievement(achievement.id);
        }
      }
    }
  };

  useEffect(() => {
    fetchUserStats();
  }, [userId]);

  useEffect(() => {
    if (userStats && achievements.length > 0) {
      checkAndUnlockAchievements();
    }
  }, [userStats, achievements]);

  return {
    userStats,
    achievements,
    loading,
    refreshStats,
    unlockAchievement,
  };
};