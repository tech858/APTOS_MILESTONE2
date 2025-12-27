export type StepperProps = {
  step: number;
  setStep: React.Dispatch<React.SetStateAction<number>>;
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
}