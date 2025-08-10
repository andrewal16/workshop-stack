import {
    uintCV,
    stringAsciiCV,
    principalCV,
    contractPrincipalCV,
    FungibleConditionCode,
    makeStandardSTXPostCondition,
    makeContractCall,
    broadcastTransaction,
    AnchorMode,
    PostConditionMode,
    callReadOnlyFunction,
    cvToJSON,
    hexToCV,
    ClarityValue,
  } from '@stacks/transactions';
  import { 
    CONTRACT_ADDRESS, 
    CONTRACT_NAME, 
    TOKEN_CONTRACT_NAME,
    NETWORK,
    TOKEN_DECIMALS 
  } from './constants';
  
  // Helper function to parse response
  export const parseResponse = (response: any) => {
    if (response.okay) {
      return response.value;
    }
    throw new Error(response.cause || 'Transaction failed');
  };
  
  // ===== TOKEN FUNCTIONS =====
  
  export const mintTokens = async (amount: number, recipient: string, senderAddress: string) => {
    const txOptions = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: TOKEN_CONTRACT_NAME,
      functionName: 'mint',
      functionArgs: [
        uintCV(amount * Math.pow(10, TOKEN_DECIMALS)),
        principalCV(recipient)
      ],
      senderAddress,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
    };
  
    return await makeContractCall(txOptions);
  };
  
  export const getTokenBalance = async (address: string) => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: TOKEN_CONTRACT_NAME,
      functionName: 'get-balance',
      functionArgs: [principalCV(address)],
      network: NETWORK,
      senderAddress: address,
    });
  
    const json = cvToJSON(result);
    return json.value.value / Math.pow(10, TOKEN_DECIMALS);
  };
  
  // ===== ADMIN FUNCTIONS =====
  
  export const setVotingPeriod = async (
    startBlock: number,
    endBlock: number,
    senderAddress: string
  ) => {
    const txOptions = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'set-voting-period',
      functionArgs: [
        uintCV(startBlock),
        uintCV(endBlock)
      ],
      senderAddress,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
    };
  
    return await makeContractCall(txOptions);
  };
  
  export const announceWinner = async (senderAddress: string) => {
    const txOptions = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'announce-winner',
      functionArgs: [],
      senderAddress,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
    };
  
    return await makeContractCall(txOptions);
  };
  
  // ===== STUDENT FUNCTIONS =====
  
  export const registerStudent = async (senderAddress: string) => {
    const txOptions = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'register-student',
      functionArgs: [],
      senderAddress,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
    };
  
    return await makeContractCall(txOptions);
  };
  
  export const addCandidate = async (
    candidateAddress: string,
    name: string,
    className: string,
    senderAddress: string
  ) => {
    const txOptions = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'add-candidate',
      functionArgs: [
        principalCV(candidateAddress),
        stringAsciiCV(name),
        stringAsciiCV(className)
      ],
      senderAddress,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
    };
  
    return await makeContractCall(txOptions);
  };
  
  export const vote = async (candidateAddress: string, senderAddress: string) => {
    const txOptions = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'vote',
      functionArgs: [principalCV(candidateAddress)],
      senderAddress,
      network: NETWORK,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
    };
  
    return await makeContractCall(txOptions);
  };
  
  // ===== READ FUNCTIONS =====
  
  export const getVotingStatus = async () => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-voting-status',
      functionArgs: [],
      network: NETWORK,
      senderAddress: CONTRACT_ADDRESS,
    });
  
    const json = cvToJSON(result);
    return json.value;
  };
  
  export const isRegistered = async (studentAddress: string) => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'is-registered',
      functionArgs: [principalCV(studentAddress)],
      network: NETWORK,
      senderAddress: studentAddress,
    });
  
    const json = cvToJSON(result);
    return json.value;
  };
  
  export const hasVoted = async (studentAddress: string) => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'has-student-voted',
      functionArgs: [principalCV(studentAddress)],
      network: NETWORK,
      senderAddress: studentAddress,
    });
  
    const json = cvToJSON(result);
    return json.value;
  };
  
  export const getCandidateInfo = async (candidateAddress: string) => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-candidate-info',
      functionArgs: [principalCV(candidateAddress)],
      network: NETWORK,
      senderAddress: CONTRACT_ADDRESS,
    });
  
    const json = cvToJSON(result);
    return json.value;
  };
  
  export const getCandidatesCount = async () => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-candidates-count',
      functionArgs: [],
      network: NETWORK,
      senderAddress: CONTRACT_ADDRESS,
    });
  
    const json = cvToJSON(result);
    return json.value;
  };
  
  export const getCandidateByIndex = async (index: number) => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-candidate-by-index',
      functionArgs: [uintCV(index)],
      network: NETWORK,
      senderAddress: CONTRACT_ADDRESS,
    });
  
    const json = cvToJSON(result);
    return json.value;
  };
  
  export const getWinner = async () => {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-winner',
      functionArgs: [],
      network: NETWORK,
      senderAddress: CONTRACT_ADDRESS,
    });
  
    const json = cvToJSON(result);
    return json.value;
  };