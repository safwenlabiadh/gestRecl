export type ClaimType = 'produit' | 'service';

export interface ProofMeta {
  id?: string;
  key?: string;
  name: string;
  type: string;
  size: number;
}

export interface ClaimData {
  type: ClaimType;
  domaine: string;
  sousDomaine: string;
  designation?: string;
  description: string;

  nature?: string[];
  preuves?: ProofMeta[];

  prestataire?: string;
  canal?: string;
  referenceId?: string;
  amountTnd?: number | null;
  region?: string;
  address?: string;
  dateIncident?: string;
  contact?: string;

  extra?: Record<string, any>;
}


export interface Claim {
  _id: string;
  trackingNumber: string;
  createdAt: string;
  status: string;
  data?: ClaimData;
}
