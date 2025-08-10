'use client';

import { useEffect, useState } from 'react';
import { getCandidatesCount, getCandidateByIndex, vote, hasVoted } from '@/lib/contracts';
import { User, Vote, Trophy, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { openContractCall } from '@stacks/connect';
import { NETWORK } from '@/lib/constants';

interface Candidate {
  principal: string;
  name: string;
  class: string;
  'vote-count': number;
  'is-active': boolean;
}

interface CandidateListProps {
  userAddress?: string | null;
  votingActive?: boolean;
}

export default function CandidateList({ userAddress, votingActive = true }: CandidateListProps) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState<string | null>(null);
  const [userHasVoted, setUserHasVoted] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const count = await getCandidatesCount();
      const candidateList: Candidate[] = [];

      for (let i = 0; i < count; i++) {
        const candidateData = await getCandidateByIndex(i);
        if (candidateData) {
          candidateList.push(candidateData);
        }
      }

      // Sort by vote count (descending)
      candidateList.sort((a, b) => b['vote-count'] - a['vote-count']);
      setCandidates(candidateList);
    } catch (error) {
      console.error('Error fetching candidates:', error);
      toast.error('Failed to fetch candidates');
    } finally {
      setLoading(false);
    }
  };

  const checkUserVoted = async () => {
    if (!userAddress) return;
    
    try {
      const voted = await hasVoted(userAddress);
      setUserHasVoted(voted);
    } catch (error) {
      console.error('Error checking vote status:', error);
    }
  };

  useEffect(() => {
    fetchCandidates();
    const interval = setInterval(fetchCandidates, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    checkUserVoted();
  }, [userAddress]);

  const handleVote = async (candidateAddress: string) => {
    if (!userAddress) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (userHasVoted) {
      toast.error('You have already voted');
      return;
    }

    if (!votingActive) {
      toast.error('Voting is not currently active');
      return;
    }

    try {
      setVoting(candidateAddress);
      const transaction = await vote(candidateAddress, userAddress);
      
      await openContractCall({
        transaction,
        onFinish: (data) => {
          toast.success('Vote submitted successfully!');
          setUserHasVoted(true);
          fetchCandidates(); // Refresh candidate list
        },
        onCancel: () => {
          toast.error('Transaction cancelled');
        },
      });
    } catch (error: any) {
      console.error('Error voting:', error);
      toast.error(error.message || 'Failed to submit vote');
    } finally {
      setVoting(null);
    }
  };

  const truncateAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (candidates.length === 0) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-8 text-center">
        <User className="w-12 h-12 text-yellow-600 dark:text-yellow-400 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          No Candidates Yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          No candidates have registered for the election.
        </p>
      </div>
    );
  }

  // Find the leading candidate
  const leadingCandidate = candidates[0];
  const totalVotes = candidates.reduce((sum, c) => sum + c['vote-count'], 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Candidates
        </h2>
        {userHasVoted && (
          <div className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-full">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">You have voted</span>
          </div>
        )}
      </div>

      {/* Leading Candidate Banner */}
      {totalVotes > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 border border-yellow-300 dark:border-yellow-700 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Currently Leading
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {leadingCandidate.name} with {leadingCandidate['vote-count']} votes
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Candidates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {candidates.map((candidate, index) => (
          <div
            key={candidate.principal}
            className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border ${
              selectedCandidate === candidate.principal
                ? 'border-purple-500 ring-2 ring-purple-200 dark:ring-purple-800'
                : 'border-gray-200 dark:border-gray-700'
            } hover:shadow-md transition-all`}
          >
            <div className="p-6">
              {/* Candidate Rank Badge */}
              {index < 3 && totalVotes > 0 && (
                <div className="flex justify-between items-start mb-4">
                  <div className={`px-2 py-1 rounded-full text-xs font-bold ${
                    index === 0 
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                      : index === 1
                      ? 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                      : 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
                  }`}>
                    #{index + 1}
                  </div>
                </div>
              )}

              {/* Candidate Info */}
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {candidate.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {candidate.name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {candidate.class}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    {truncateAddress(candidate.principal)}
                  </p>
                </div>
              </div>

              {/* Vote Count */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Votes</span>
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    {candidate['vote-count']}
                  </span>
                </div>
                {totalVotes > 0 && (
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-purple-600 to-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${(candidate['vote-count'] / totalVotes) * 100}%`
                      }}
                    />
                  </div>
                )}
                {totalVotes > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {Math.round((candidate['vote-count'] / totalVotes) * 100)}% of total votes
                  </p>
                )}
              </div>

              {/* Vote Button */}
              {votingActive && !userHasVoted && userAddress && (
                <button
                  onClick={() => handleVote(candidate.principal)}
                  disabled={voting !== null}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    voting === candidate.principal
                      ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-wait'
                      : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 transform hover:scale-105'
                  }`}
                >
                  {voting === candidate.principal ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Voting...</span>
                    </>
                  ) : (
                    <>
                      <Vote className="w-4 h-4" />
                      <span>Vote</span>
                    </>
                  )}
                </button>
              )}

              {/* Status Badges */}
              {!votingActive && (
                <div className="text-center py-2 px-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Voting Not Active
                  </span>
                </div>
              )}
              
              {userHasVoted && votingActive && (
                <div className="text-center py-2 px-4 bg-green-100 dark:bg-green-900/20 rounded-lg">
                  <span className="text-sm text-green-700 dark:text-green-400">
                    Already Voted
                  </span>
                </div>
              )}

              {!userAddress && votingActive && (
                <div className="text-center py-2 px-4 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                  <span className="text-sm text-yellow-700 dark:text-yellow-400">
                    Connect Wallet to Vote
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}