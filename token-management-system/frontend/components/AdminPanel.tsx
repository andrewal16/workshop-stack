'use client';

import { useState } from 'react';
import { setVotingPeriod, announceWinner, mintTokens, getWinner } from '@/lib/contracts';
import { Settings, Trophy, Coins, Calendar, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { openContractCall } from '@stacks/connect';
import { TOKEN_SYMBOL } from '@/lib/constants';

interface AdminPanelProps {
  userAddress: string;
  isAdmin: boolean;
}

export default function AdminPanel({ userAddress, isAdmin }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'period' | 'tokens' | 'winner'>('period');
  const [loading, setLoading] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  
  // Voting Period Form
  const [periodForm, setPeriodForm] = useState({
    startBlock: '',
    endBlock: '',
  });

  // Token Mint Form
  const [tokenForm, setTokenForm] = useState({
    amount: '',
    recipient: '',
  });

  if (!isAdmin) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
          <p className="text-red-800 dark:text-red-200">
            You do not have admin privileges
          </p>
        </div>
      </div>
    );
  }

  const handleSetVotingPeriod = async () => {
    if (!periodForm.startBlock || !periodForm.endBlock) {
      toast.error('Please fill in all fields');
      return;
    }

    const start = parseInt(periodForm.startBlock);
    const end = parseInt(periodForm.endBlock);

    if (start >= end) {
      toast.error('End block must be greater than start block');
      return;
    }

    try {
      setLoading(true);
      const transaction = await setVotingPeriod(start, end, userAddress);
      
      await openContractCall({
        transaction,
        onFinish: (data) => {
          toast.success('Voting period set successfully!');
          setPeriodForm({ startBlock: '', endBlock: '' });
        },
        onCancel: () => {
          toast.error('Transaction cancelled');
        },
      });
    } catch (error: any) {
      console.error('Error setting voting period:', error);
      toast.error(error.message || 'Failed to set voting period');
    } finally {
      setLoading(false);
    }
  };

  const handleMintTokens = async () => {
    if (!tokenForm.amount || !tokenForm.recipient) {
      toast.error('Please fill in all fields');
      return;
    }

    const amount = parseFloat(tokenForm.amount);
    if (amount <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }

    try {
      setLoading(true);
      const transaction = await mintTokens(amount, tokenForm.recipient, userAddress);
      
      await openContractCall({
        transaction,
        onFinish: (data) => {
          toast.success(`Successfully minted ${amount} ${TOKEN_SYMBOL} tokens!`);
          setTokenForm({ amount: '', recipient: '' });
        },
        onCancel: () => {
          toast.error('Transaction cancelled');
        },
      });
    } catch (error: any) {
      console.error('Error minting tokens:', error);
      toast.error(error.message || 'Failed to mint tokens');
    } finally {
      setLoading(false);
    }
  };

  const handleAnnounceWinner = async () => {
    try {
      setLoading(true);
      
      // First, get the winner
      const winnerAddress = await getWinner();
      setWinner(winnerAddress);
      
      // Then announce officially
      const transaction = await announceWinner(userAddress);
      
      await openContractCall({
        transaction,
        onFinish: (data) => {
          toast.success('Winner announced successfully!');
        },
        onCancel: () => {
          toast.error('Transaction cancelled');
        },
      });
    } catch (error: any) {
      console.error('Error announcing winner:', error);
      toast.error(error.message || 'Failed to announce winner');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentBlock = async () => {
    try {
      const response = await fetch('https://api.testnet.hiro.so/v2/info');
      const data = await response.json();
      return data.stacks_tip_height;
    } catch (error) {
      console.error('Error fetching current block:', error);
      return null;
    }
  };

  const handleUseCurrentBlock = async () => {
    const currentBlock = await getCurrentBlock();
    if (currentBlock) {
      setPeriodForm({
        ...periodForm,
        startBlock: (currentBlock + 10).toString(), // Start 10 blocks from now
      });
      toast.success(`Current block: ${currentBlock}`);
    } else {
      toast.error('Failed to fetch current block');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <Settings className="w-6 h-6 text-purple-600" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Admin Control Panel
          </h2>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('period')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 font-medium transition-colors ${
            activeTab === 'period'
              ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Voting Period</span>
        </button>
        <button
          onClick={() => setActiveTab('tokens')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 font-medium transition-colors ${
            activeTab === 'tokens'
              ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>Mint Tokens</span>
        </button>
        <button
          onClick={() => setActiveTab('winner')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 font-medium transition-colors ${
            activeTab === 'winner'
              ? 'text-purple-600 dark:text-purple-400 border-b-2 border-purple-600 dark:border-purple-400'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Announce Winner</span>
        </button>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Voting Period Tab */}
        {activeTab === 'period' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Set Voting Period
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Define the block range during which voting will be active
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Start Block
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={periodForm.startBlock}
                  onChange={(e) => setPeriodForm({ ...periodForm, startBlock: e.target.value })}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., 150000"
                />
                <button
                  onClick={handleUseCurrentBlock}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Use Current
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                End Block
              </label>
              <input
                type="number"
                value={periodForm.endBlock}
                onChange={(e) => setPeriodForm({ ...periodForm, endBlock: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                placeholder="e.g., 200000"
              />
              {periodForm.startBlock && periodForm.endBlock && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Duration: {parseInt(periodForm.endBlock) - parseInt(periodForm.startBlock)} blocks 
                  (~{Math.round((parseInt(periodForm.endBlock) - parseInt(periodForm.startBlock)) * 10 / 60)} hours)
                </p>
              )}
            </div>

            <button
              onClick={handleSetVotingPeriod}
              disabled={loading || !periodForm.startBlock || !periodForm.endBlock}
              className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                loading || !periodForm.startBlock || !periodForm.endBlock
                  ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 transform hover:scale-105'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Setting Period...</span>
                </>
              ) : (
                <>
                  <Calendar className="w-4 h-4" />
                  <span>Set Voting Period</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Mint Tokens Tab */}
        {activeTab === 'tokens' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Mint {TOKEN_SYMBOL} Tokens
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Create new tokens for distribution to students
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Amount ({TOKEN_SYMBOL})
              </label>
              <input
                type="number"
                step="0.01"
                value={tokenForm.amount}
                onChange={(e) => setTokenForm({ ...tokenForm, amount: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                placeholder="e.g., 100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Recipient Address
              </label>
              <input
                type="text"
                value={tokenForm.recipient}
                onChange={(e) => setTokenForm({ ...tokenForm, recipient: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                placeholder="ST3YAB94DD2G28MA4513BVHMMQVXQ73W73J2RM3H2"
              />
            </div>

            <button
              onClick={handleMintTokens}
              disabled={loading || !tokenForm.amount || !tokenForm.recipient}
              className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                loading || !tokenForm.amount || !tokenForm.recipient
                  ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 transform hover:scale-105'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Minting...</span>
                </>
              ) : (
                <>
                  <Coins className="w-4 h-4" />
                  <span>Mint Tokens</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Announce Winner Tab */}
        {activeTab === 'winner' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Announce Election Winner
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Officially announce the winner after voting has ended
              </p>
            </div>

            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
                <AlertCircle className="w-5 h-5" />
                <p className="text-sm font-medium">Important</p>
              </div>
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                Make sure voting has ended before announcing the winner. This action is final and cannot be undone.
              </p>
            </div>

            {winner && (
              <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="text-sm font-medium text-green-800 dark:text-green-200 mb-1">
                  Winner Address:
                </p>
                <p className="font-mono text-xs text-green-700 dark:text-green-300">
                  {winner}
                </p>
              </div>
            )}

            <button
              onClick={handleAnnounceWinner}
              disabled={loading}
              className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                loading
                  ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 transform hover:scale-105'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Announcing...</span>
                </>
              ) : (
                <>
                  <Trophy className="w-4 h-4" />
                  <span>Announce Winner</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}