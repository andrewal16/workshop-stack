'use client';

import { useState, useEffect } from 'react';
import WalletConnect from '@/components/WalletConnect';
import VotingStatus from '@/components/VotingStatus';
import CandidateList from '@/components/CandidateList';
import RegisterStudent from '@/components/RegisterStudent';
import AdminPanel from '@/components/AdminPanel';
import { getVotingStatus } from '@/lib/contracts';
import { CONTRACT_ADDRESS } from '@/lib/constants';
import { GraduationCap, Users, Trophy, Shield } from 'lucide-react';

export default function Home() {
  const [userAddress, setUserAddress] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [votingActive, setVotingActive] = useState(false);
  const [activeTab, setActiveTab] = useState<'vote' | 'register' | 'admin'>('vote');

  const checkVotingStatus = async () => {
    try {
      const status = await getVotingStatus();
      const currentBlock = status['current-block'];
      const startBlock = status['start-block'];
      const endBlock = status['end-block'];
      
      setVotingActive(currentBlock >= startBlock && currentBlock <= endBlock);
    } catch (error) {
      console.error('Error checking voting status:', error);
    }
  };

  useEffect(() => {
    checkVotingStatus();
    const interval = setInterval(checkVotingStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleConnect = (address: string) => {
    setUserAddress(address);
    setIsAdmin(address === CONTRACT_ADDRESS);
    
    // Auto switch to admin tab if user is admin
    if (address === CONTRACT_ADDRESS) {
      setActiveTab('admin');
    }
  };

  const handleDisconnect = () => {
    setUserAddress(null);
    setIsAdmin(false);
    setActiveTab('vote');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Classroom Voting
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Powered by Stacks Blockchain
                </p>
              </div>
            </div>
            <WalletConnect onConnect={handleConnect} onDisconnect={handleDisconnect} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Democratic Classroom Elections
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Transparent, secure, and fair voting system for electing your class leader. 
            Every vote counts and is permanently recorded on the blockchain.
          </p>
        </div>

        {/* Voting Status */}
        <div className="mb-8">
          <VotingStatus />
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mb-8">
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setActiveTab('vote')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-4 font-medium transition-colors ${
                activeTab === 'vote'
                  ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400 bg-purple-50 dark:bg-purple-900/20'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700/50'
              }`}
            >
              <Users className="w-5 h-5" />
              <span>Candidates & Voting</span>
            </button>
            <button
              onClick={() => setActiveTab('register')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-4 font-medium transition-colors ${
                activeTab === 'register'
                  ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400 bg-purple-50 dark:bg-purple-900/20'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700/50'
              }`}
            >
              <Trophy className="w-5 h-5" />
              <span>Registration</span>
            </button>
            {isAdmin && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-4 font-medium transition-colors ${
                  activeTab === 'admin'
                    ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400 bg-purple-50 dark:bg-purple-900/20'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700/50'
                }`}
              >
                <Shield className="w-5 h-5" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-8">
          {activeTab === 'vote' && (
            <CandidateList 
              userAddress={userAddress} 
              votingActive={votingActive}
            />
          )}

          {activeTab === 'register' && (
            <RegisterStudent 
              userAddress={userAddress}
              onRegistered={() => {
                // Optionally refresh status or switch tabs
                checkVotingStatus();
              }}
            />
          )}

          {activeTab === 'admin' && userAddress && (
            <AdminPanel 
              userAddress={userAddress}
              isAdmin={isAdmin}
            />
          )}
        </div>

        {/* Footer */}
        <footer className="mt-16 py-8 border-t border-gray-200 dark:border-gray-700">
          <div className="text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              © 2024 Classroom Voting System. Built with ❤️ on Stacks Blockchain
            </p>
            <div className="flex items-center justify-center gap-4 mt-4">
              <a
                href={`https://explorer.hiro.so/address/${CONTRACT_ADDRESS}?chain=testnet`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-purple-600 dark:text-purple-400 hover:underline"
              >
                View Contract
              </a>
              <span className="text-gray-400">•</span>
              <a
                href="https://docs.stacks.co"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-purple-600 dark:text-purple-400 hover:underline"
              >
                Stacks Docs
              </a>
              <span className="text-gray-400">•</span>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-purple-600 dark:text-purple-400 hover:underline"
              >
                GitHub
              </a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}