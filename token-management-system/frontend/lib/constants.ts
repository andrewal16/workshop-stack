import { StacksTestnet, StacksMainnet } from '@stacks/network';

// Network Configuration
export const IS_MAINNET = false;
export const NETWORK = IS_MAINNET ? new StacksMainnet() : new StacksTestnet();

// Contract Configuration
export const CONTRACT_ADDRESS = 'ST3YAB94DD2G28MA4513BVHMMQVXQ73W73J2RM3H2';
export const CONTRACT_NAME = 'classroom-voting-v3'; // Update sesuai nama contract Anda
export const TOKEN_CONTRACT_NAME = 'babayo-token-v3'; // Update sesuai nama token Anda

// API Configuration
export const STACKS_API_URL = IS_MAINNET 
  ? 'https://api.mainnet.hiro.so'
  : 'https://api.testnet.hiro.so';

export const EXPLORER_URL = IS_MAINNET
  ? 'https://explorer.hiro.so'
  : 'https://explorer.hiro.so/?chain=testnet';

// Token Configuration
export const TOKEN_DECIMALS = 6;
export const TOKEN_SYMBOL = 'BBY';

// App Configuration
export const APP_NAME = 'Classroom Voting System';
export const APP_ICON = '/logo.png';

// Error Messages
export const ERROR_MESSAGES = {
  200: 'Only admin can perform this action',
  201: 'Not registered as student',
  202: 'Already registered',
  203: 'Already voted',
  204: 'Voting has not started',
  205: 'Voting has ended',
  206: 'Invalid candidate',
  207: 'Already a candidate',
  208: 'No candidates available',
  209: 'Insufficient BBY token balance',
  210: 'Invalid voting period',
};