export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type FieldManager = {
  id: number;
  name: string;
  email: string;
  mobile_number: string | null;
  employee_id: string | null;
  approval_status: ApprovalStatus;
  rejection_reason: string | null;
  is_active: boolean;
};

export type Session = {
  access_token: string;
  refresh_token: string;
  expires_at: string;
  user: FieldManager;
};

export type Shift = {
  id: number;
  status: 'clocked_in' | 'clocked_out';
  clocked_in_at: string;
  clocked_out_at: string | null;
  last_heartbeat_at: string;
};

export type InterviewQuestion = {
  id: number;
  label: string;
  type: 'short_text' | 'long_text' | 'yes_no' | 'single_choice' | 'numeric';
  options: string[] | null;
  required: boolean;
  position: number;
};

export type Assignment = {
  id: number;
  assignment_type: 'delivery' | 'interview';
  state: 'queued' | 'active' | 'finalized' | 'failed' | 'cancelled';
  queue_position: number;
  queue_version: number;
  visit_started_at: string | null;
  finalized_at: string | null;
  service_duration_seconds: number | null;
  tracking_number: string;
  client_name: string;
  address: string;
  campaign: string | null;
  priority: string;
  scheduled_at: string | null;
  destination_latitude: number | null;
  destination_longitude: number | null;
  offline_permit?: string;
  items?: { id: number; name: string; reference: string | null; quantity: number; notes: string | null }[];
  interview_template?: { id: number; name: string; description: string | null; questions: InterviewQuestion[] } | null;
};

export type Coordinates = { latitude: number; longitude: number; accuracy?: number | null };
