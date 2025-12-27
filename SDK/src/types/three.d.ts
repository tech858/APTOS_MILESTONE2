export type StepperProps = {
  step: number;
  setStep: React.Dispatch<React.SetStateAction<number>>;
};


export type TargetSlice = {
  value: string;
  start: number;
  end: number;
};

export type AssertResponseItem = {
  key: string;
  operation?: ">" | "<" | "=";
  value?: string;
  tips?: string;
  isPublic?: boolean;
  targetSlice?: TargetSlice[];
};

export type VerifyResult = {
  verify_result: boolean;
  data: string;
  url: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  asserts: {
    response: AssertResponseItem[];
  };
  verify_timestamp: number;
};

export type KycPayload = {
  success: boolean;
  data: {
    task: string;
    signature: string;
    result: VerifyResult;
    validatorAddress: string;
    data: {
      isMale: boolean;
      expiry_date: string;
      country: string;
    };
  };
};
export interface Payload {
  applicant_id: string | number;
  type: string;
  front_side_id: string;
  back_side_id?: string;
  document_number?: string;
  additional_number?: string;
  issue_date?: string;
  expiry_date?: string;
  issuing_authority?: string;
  selfie_side_id?: string;
  auto_verify?:boolean;
}
export interface ZkTask {
  id: string;
  taskId: string;
  user_id: string;
  allocatorAddress: string;
  publicFieldsHash: string;
  allocatorSignature: string;
  uHash: string;
  validatorAddress: string;
  validatorSignature: string;
  kyc_key: string;
  kyc_stat: string;
  kyb_stat: string;
  amlb_stat: string;
  amli_stat: string;
  metadata_ocr: Record<string, unknown>;
  liveliness: string;
  applicant_id: string;
  services:string;
  Firstname:string;
  Lastname:string;
  ExpirationDate:Date;
}
export type PricingField = 'pricing' | 'pricingKYC' | 'pricingFull';

export type PricingResponse<K extends PricingField> = {
  [P in K]: number;
};
const decrypted = decryptJson(row.encrypted_data, ENCRYPTION_KEY) as {
  taskId: string;
  user_id: string;
  allocatorAddress: string;
  publicFieldsHash: string;
  allocatorSignature: string;
  uHash: string;
  validatorAddress: string;
  validatorSignature: string;
  kyc_key: string;
  kyc_stat: string;
  kyb_stat: string;
  amlb_stat: string;
  amli_stat: string;
  metadata_ocr?: Record<string, unknown>;
  liveliness: string;
  applicant_id: string;
  services?: string;
};

export type ZKPassVerification = {
  task: string;
  signature: string;
  result: {
    verify_result: boolean;
    data: string;
    url: string;
    method: string;
    asserts: {
      request: {
        query: {
          key: string;
          value: string;
        }[];
      };
      response: {
        key: string;
        isPublic: boolean;
      }[];
    };
    verify_timestamp: number;
  };
  validatorAddress: string;
  data: {
    reward: number;
  };
};
