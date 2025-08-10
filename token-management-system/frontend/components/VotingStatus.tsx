'use client';

import { useEffect, useState } from 'react';
import { getVotingStatus } from '@/lib/contracts';
import { Clock, Users, Vote, Trophy, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface VotingStatusData {
  'start-block': number;
  'end-block': number;
  'total-voters': number;
  'total-votes': number;
  'winner-announced': boolean;
  'current-block': number;
}

export default function VotingStatus() {
  const [status, setStatus] = useState<VotingStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [votingState, setVotingState] = useState<'not-started' | 'active' | 'ended'>('not-started');

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const result = await getVotingStatus();
      setStatus(result);
      
      // Determine voting state
      if (result['current-block'] < result['start-block']) {
        setVotingState('not-started');
      } else if (result['current-block'] <= result['end-block']) {
        setVotingState('active');
      } else {
        setVotingState('ended');
      }
    } catch (error) {
      console.error('Error fetching voting status:', error);
      toast.error('Failed to fetch voting status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-gray-200 dark:bg-gray-700 h-32 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <AlertCircle className="w-5 h-5" />
          <span>Unable to fetch voting status</span>
        </div>
      </div>
    );
  }

  const getStateColor = () => {
    switch (votingState) {
      case 'not-started':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'ended':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const getStateText = () => {
    switch (votingState) {
      case 'not-started':
        return 'Not Started';
      case 'active':
        return 'Active';
      case 'ended':
        return status['winner-announced'] ? 'Completed' : 'Ended';
    }
  };

  const blocksRemaining = votingState === 'active' 
    ? status['end-block'] - status['current-block']
    : votingState === 'not-started'
    ? status['start-block'] - status['current-block']
    : 0;

  return (
    <div className="space-y-4">
      {/* Status Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Voting Status
        </h2>
        <div className={`px-4 py-2 rounded-full font-semibold ${getStateColor()}`}>
          {getStateText()}
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Voting Period Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <Clock className="w-8 h-8 text-purple-500" />
            {votingState === 'active' && (
              <span className="text-xs font-medium text-green-500">LIVE</span>
            )}
          </div>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            Voting Period
          </h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {status['start-block']} - {status['end-block']}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Current Block: {status['current-block']}
          </p>
          {blocksRemaining > 0 && (
            <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
              {blocksRemaining} blocks remaining
            </p>
          )}
        </div>

        {/* Registered Voters Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <Users className="w-8 h-8 text-blue-500" />
          </div>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            Registered Voters
          </h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {status['total-voters']}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Eligible students
          </p>
        </div>

        {/* Total Votes Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <Vote className="w-8 h-8 text-green-500" />
          </div>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            Votes Cast
          </h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {status['total-votes']}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {status['total-voters'] > 0 
              ? `${Math.round((status['total-votes'] / status['total-voters']) * 100)}% participation`
              : 'No voters yet'}
          </p>
        </div>

        {/* Winner Status Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <Trophy className="w-8 h-8 text-yellow-500" />
          </div>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
            Winner Status
          </h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {status['winner-announced'] ? 'Announced' : 'Pending'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {votingState === 'ended' 
              ? status['winner-announced'] 
                ? 'Results are final'
                : 'Awaiting announcement'
              : 'Voting in progress'}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      {votingState === 'active' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Voting Progress
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {Math.round(((status['current-block'] - status['start-block']) / 
                (status['end-block'] - status['start-block'])) * 100)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-purple-600 to-blue-600 h-2 rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, 
                  ((status['current-block'] - status['start-block']) / 
                  (status['end-block'] - status['start-block'])) * 100
                ))}%`
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}