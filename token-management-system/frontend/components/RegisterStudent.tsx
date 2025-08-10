'use client';

import { useState, useEffect } from 'react';
import { registerStudent, addCandidate, isRegistered, getTokenBalance } from '@/lib/contracts';
import { UserPlus, Award, Loader2, Check, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { openContractCall } from '@stacks/connect';
import { TOKEN_SYMBOL } from '@/lib/constants';

interface RegisterStudentProps {
  userAddress?: string | null;
  onRegistered?: () => void;
}

export default function RegisterStudent({ userAddress, onRegistered }: RegisterStudentProps) {
  const [isStudentRegistered, setIsStudentRegistered] = useState(false);
  const [tokenBalance, setTokenBalance] = useState(0);
  const [registering, setRegistering] = useState(false);
  const [addingCandidate, setAddingCandidate] = useState(false);
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [candidateForm, setCandidateForm] = useState({
    name: '',
    class: '',
  });

  const checkRegistration = async () => {
    if (!userAddress) return;
    
    try {
      const registered = await isRegistered(userAddress);
      setIsStudentRegistered(registered);
      
      const balance = await getTokenBalance(userAddress);
      setTokenBalance(balance);
    } catch (error) {
      console.error('Error checking registration:', error);
    }
  };

  useEffect(() => {
    checkRegistration();
  }, [userAddress]);

  const handleRegisterStudent = async () => {
    if (!userAddress) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (tokenBalance < 1) {
      toast.error(`You need at least 1 ${TOKEN_SYMBOL} token to register`);
      return;
    }

    try {
      setRegistering(true);
      const transaction = await registerStudent(userAddress);
      
      await openContractCall({
        transaction,
        onFinish: (data) => {
          toast.success('Successfully registered as a student!');
          setIsStudentRegistered(true);
          onRegistered?.();
        },
        onCancel: () => {
          toast.error('Transaction cancelled');
        },
      });
    } catch (error: any) {
      console.error('Error registering:', error);
      toast.error(error.message || 'Failed to register');
    } finally {
      setRegistering(false);
    }
  };

  const handleAddCandidate = async () => {
    if (!userAddress) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!candidateForm.name || !candidateForm.class) {
      toast.error('Please fill in all fields');
      return;
    }

    if (candidateForm.name.length > 50) {
      toast.error('Name must be less than 50 characters');
      return;
    }

    if (candidateForm.class.length > 20) {
      toast.error('Class must be less than 20 characters');
      return;
    }

    try {
      setAddingCandidate(true);
      const transaction = await addCandidate(
        userAddress, // Register self as candidate
        candidateForm.name,
        candidateForm.class,
        userAddress
      );
      
      await openContractCall({
        transaction,
        onFinish: (data) => {
          toast.success('Successfully registered as a candidate!');
          setShowCandidateForm(false);
          setCandidateForm({ name: '', class: '' });
        },
        onCancel: () => {
          toast.error('Transaction cancelled');
        },
      });
    } catch (error: any) {
      console.error('Error adding candidate:', error);
      toast.error(error.message || 'Failed to register as candidate');
    } finally {
      setAddingCandidate(false);
    }
  };

  if (!userAddress) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
          <p className="text-yellow-800 dark:text-yellow-200">
            Please connect your wallet to register
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Token Balance Card */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              Your {TOKEN_SYMBOL} Balance
            </h3>
            <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              {tokenBalance.toFixed(2)} {TOKEN_SYMBOL}
            </p>
          </div>
          {tokenBalance < 1 && (
            <div className="text-right">
              <p className="text-sm text-red-600 dark:text-red-400">
                Insufficient balance
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Need at least 1 {TOKEN_SYMBOL}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Registration Status */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Registration Status
        </h3>
        
        {isStudentRegistered ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
              <p className="text-green-800 dark:text-green-200 font-medium">
                You are registered as a student
              </p>
            </div>

            {/* Candidate Registration */}
            {!showCandidateForm ? (
              <button
                onClick={() => setShowCandidateForm(true)}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all transform hover:scale-105"
              >
                <Award className="w-5 h-5" />
                <span className="font-medium">Become a Candidate</span>
              </button>
            ) : (
              <div className="space-y-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <h4 className="font-medium text-gray-900 dark:text-white">
                  Candidate Registration
                </h4>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={candidateForm.name}
                    onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Enter your full name"
                    maxLength={50}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {candidateForm.name.length}/50 characters
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Class
                  </label>
                  <input
                    type="text"
                    value={candidateForm.class}
                    onChange={(e) => setCandidateForm({ ...candidateForm, class: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., XII-IPA-1"
                    maxLength={20}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {candidateForm.class.length}/20 characters
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleAddCandidate}
                    disabled={addingCandidate || !candidateForm.name || !candidateForm.class}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                      addingCandidate || !candidateForm.name || !candidateForm.class
                        ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700'
                    }`}
                  >
                    {addingCandidate ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Registering...</span>
                      </>
                    ) : (
                      <>
                        <Award className="w-4 h-4" />
                        <span>Register</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setShowCandidateForm(false);
                      setCandidateForm({ name: '', class: '' });
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-600 dark:text-gray-400">
              Register as a student to participate in voting
            </p>
            
            <button
              onClick={handleRegisterStudent}
              disabled={registering || tokenBalance < 1}
              className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                registering || tokenBalance < 1
                  ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 transform hover:scale-105'
              }`}
            >
              {registering ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  <span>Register as Student</span>
                </>
              )}
            </button>

            {tokenBalance < 1 && (
              <p className="text-sm text-red-600 dark:text-red-400 text-center">
                You need at least 1 {TOKEN_SYMBOL} token to register
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}