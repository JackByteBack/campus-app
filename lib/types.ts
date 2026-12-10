export type UserRole = 'student' | 'cr' | 'lecturer' | 'practical_lecturer' | 'admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type DocumentType = 'notes' | 'assignment' | 'pyq' | 'practical_manual' | 'timetable';
export type PrintStatus = 'draft' | 'sent_to_shop' | 'confirmed' | 'ready' | 'collected' | 'closed';
export type SplitMode = 'equal' | 'per_student';
export type PaymentMethod = 'upi' | 'cash';
export type PaymentStatus = 'pending' | 'awaiting_check' | 'cash_promised' | 'confirmed' | 'rejected';

export type Division = {
  id: string;
  department: string;
  year: number;
  name: string;
};

export type Batch = {
  id: string;
  division_id: string;
  name: string;
};

export type Subject = {
  id: string;
  name: string;
  code: string | null;
  division_id: string | null;
};

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  division_id: string | null;
  batch_id: string | null;
  upi_id: string | null;
  created_at: string;
};

export type PublicProfile = Pick<Profile, 'id' | 'full_name' | 'role'> & {
  division_id: string | null;
  batch_id: string | null;
};

export type TimetableSlot = {
  id: string;
  subject_id: string | null;
  division_id: string;
  batch_id: string | null;
  lecturer_id: string | null;
  weekday: number;
  start_time: string;
  end_time: string;
  room: string | null;
  subject?: Subject | null;
  lecturer?: Pick<Profile, 'id' | 'full_name'> | null;
};

export type TimetableChange = {
  id: string;
  slot_id: string | null;
  on_date: string;
  new_room: string | null;
  new_start: string | null;
  new_end: string | null;
  cancelled: boolean;
  note: string | null;
  posted_by: string | null;
  created_at: string;
};

export type Announcement = {
  id: string;
  author_id: string | null;
  title: string;
  body: string;
  division_id: string;
  batch_id: string | null;
  created_at: string;
  author?: Pick<Profile, 'id' | 'full_name' | 'role'> | null;
};

export type Board = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
};

export type Document = {
  id: string;
  uploader_id: string | null;
  subject_id: string | null;
  board_id: string | null;
  type: DocumentType;
  title: string;
  file_path: string;
  division_id: string | null;
  batch_id: string | null;
  status: ApprovalStatus;
  approved_by: string | null;
  created_at: string;
  subject?: Subject | null;
  board?: Board | null;
  uploader?: Pick<Profile, 'id' | 'full_name'> | null;
  tags?: string[];
};

export type PrintJob = {
  id: string;
  leader_id: string;
  collector_id: string;
  division_id: string | null;
  file_path: string;
  copies: number;
  color: boolean;
  split: SplitMode;
  deadline: string | null;
  status: PrintStatus;
  total_amount: number | null;
  snap2doc_job_id: string | null;
  created_at: string;
  leader?: Pick<Profile, 'id' | 'full_name'> | null;
  collector?: Pick<Profile, 'id' | 'full_name' | 'upi_id'> | null;
  member_count?: number;
  collected_amount?: number;
  confirmed_count?: number;
};

export type PrintJobMember = {
  id: string;
  job_id: string;
  student_id: string | null;
  pages: number | null;
  amount: number;
  student?: Pick<Profile, 'id' | 'full_name'> | null;
};

export type Payment = {
  id: string;
  member_id: string;
  method: PaymentMethod | null;
  amount_paid: number;
  txn_id: string | null;
  proof_path: string | null;
  status: PaymentStatus;
  confirmed_by: string | null;
  confirmed_at: string | null;
  created_at: string;
  member?: PrintJobMember | null;
  log?: PaymentLogEntry[];
};

export type PaymentLogEntry = {
  id: string;
  payment_id: string | null;
  action: string;
  amount: number | null;
  method: PaymentMethod | null;
  by_user: string | null;
  note: string | null;
  at: string;
};

export type Doubt = {
  id: string;
  asker_id: string | null;
  subject_id: string | null;
  body: string;
  answer: string | null;
  answered_by: string | null;
  created_at: string;
  subject?: Subject | null;
  asker?: Pick<Profile, 'id' | 'full_name'> | null;
  answerer?: Pick<Profile, 'id' | 'full_name' | 'role'> | null;
};

export type Notification = {
  id: string;
  user_id: string | null;
  title: string | null;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};
