export interface VPNServer {
  id: string;
  country: string;
  city: string;
  ip: string;
  flag: string;
  lat: number;
  lng: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  credits: number;
  subscriptionType: 'free' | 'premium';
  lastConnectedAt?: string;
  favoriteServers: string[];
}

export interface ConnectionLog {
  id?: string;
  userId: string;
  serverId: string;
  serverName: string;
  startTime: any;
  duration?: number;
  bandwidthUsed?: number;
  ipAddress: string;
}
