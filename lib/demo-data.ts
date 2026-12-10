import type {
  Announcement,
  Board,
  Batch,
  Division,
  Document,
  Doubt,
  Notification,
  PrintJob,
  PrintJobMember,
  Payment,
  PaymentLogEntry,
  Profile,
  Subject,
  TimetableChange,
  TimetableSlot,
} from './types';

export const demoDivision: Division = {
  id: '11111111-1111-4111-8111-111111111111',
  department: 'BCA',
  year: 3,
  name: 'A',
};

export const demoOtherDivision: Division = {
  id: '22222222-2222-4222-8222-222222222222',
  department: 'BCA',
  year: 3,
  name: 'B',
};

export const demoDivisions: Division[] = [demoDivision, demoOtherDivision];

export const demoBatches: Batch[] = [
  { id: 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', division_id: demoDivision.id, name: 'A1' },
  { id: 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2', division_id: demoDivision.id, name: 'A2' },
  { id: 'a3a3a3a3-a3a3-4a3a-8a3a-a3a3a3a3a3a3', division_id: demoDivision.id, name: 'A3' },
  { id: 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1', division_id: demoOtherDivision.id, name: 'B1' },
  { id: 'b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2', division_id: demoOtherDivision.id, name: 'B2' },
  { id: 'b3b3b3b3-b3b3-4b3b-8b3b-b3b3b3b3b3b3', division_id: demoOtherDivision.id, name: 'B3' },
];

export const demoSubjects: Subject[] = [
  { id: '10000000-0000-4000-8000-000000000001', name: 'Web Technology', code: 'BCA301', division_id: demoDivision.id },
  { id: '10000000-0000-4000-8000-000000000002', name: 'Database Systems', code: 'BCA302', division_id: demoDivision.id },
  { id: '10000000-0000-4000-8000-000000000003', name: 'Java Programming', code: 'BCA303', division_id: demoDivision.id },
  { id: '10000000-0000-4000-8000-000000000004', name: 'Software Engineering', code: 'BCA304', division_id: demoDivision.id },
  { id: '10000000-0000-4000-8000-000000000005', name: 'Web Technology Lab', code: 'BCA301L', division_id: demoDivision.id },
];

export const demoBoards: Board[] = [
  { id: '1b000000-0000-4000-8000-000000000001', name: 'Exam Notes', slug: 'exam-notes', description: 'Unit and exam preparation material', sort_order: 1 },
  { id: '1b000000-0000-4000-8000-000000000002', name: 'Placement Prep', slug: 'placement-prep', description: 'Aptitude, interview and coding material', sort_order: 2 },
  { id: '1b000000-0000-4000-8000-000000000003', name: 'Practical Manuals', slug: 'practical-manuals', description: 'Lab manuals and observations', sort_order: 3 },
  { id: '1b000000-0000-4000-8000-000000000004', name: 'Assignments', slug: 'assignments', description: 'Assignment briefs and solutions', sort_order: 4 },
];

export const demoProfiles: Profile[] = [
  { id: '00000000-0000-4000-8000-000000000001', full_name: 'Priya Menon', role: 'admin', division_id: null, batch_id: null, upi_id: null, created_at: '2026-07-01T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao', role: 'lecturer', division_id: demoDivision.id, batch_id: null, upi_id: null, created_at: '2026-07-02T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000003', full_name: 'Ms. Kavita Iyer', role: 'practical_lecturer', division_id: demoDivision.id, batch_id: null, upi_id: null, created_at: '2026-07-03T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000004', full_name: 'Neha Kulkarni', role: 'cr', division_id: demoDivision.id, batch_id: demoBatches[0].id, upi_id: 'neha@upi', created_at: '2026-07-04T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000005', full_name: 'Aarav Shah', role: 'student', division_id: demoDivision.id, batch_id: demoBatches[0].id, upi_id: 'aarav@upi', created_at: '2026-07-05T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000006', full_name: 'Ishita Nair', role: 'student', division_id: demoDivision.id, batch_id: demoBatches[0].id, upi_id: 'ishita@upi', created_at: '2026-07-05T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000007', full_name: 'Rohan Mehta', role: 'student', division_id: demoDivision.id, batch_id: demoBatches[1].id, upi_id: 'rohan@upi', created_at: '2026-07-05T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000008', full_name: 'Sneha Patil', role: 'student', division_id: demoDivision.id, batch_id: demoBatches[0].id, upi_id: 'sneha@upi', created_at: '2026-07-05T09:00:00.000Z' },
];

export const demoTimetableSlots: TimetableSlot[] = [
  { id: '11000000-0000-4000-8000-000000000001', subject_id: demoSubjects[0].id, division_id: demoDivision.id, batch_id: null, lecturer_id: '00000000-0000-4000-8000-000000000002', weekday: 5, start_time: '09:00:00', end_time: '10:00:00', room: '302', subject: demoSubjects[0], lecturer: { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao' } },
  { id: '11000000-0000-4000-8000-000000000002', subject_id: demoSubjects[1].id, division_id: demoDivision.id, batch_id: null, lecturer_id: '00000000-0000-4000-8000-000000000002', weekday: 1, start_time: '11:00:00', end_time: '12:00:00', room: '304', subject: demoSubjects[1], lecturer: { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao' } },
  { id: '11000000-0000-4000-8000-000000000003', subject_id: demoSubjects[4].id, division_id: demoDivision.id, batch_id: demoBatches[0].id, lecturer_id: '00000000-0000-4000-8000-000000000003', weekday: 5, start_time: '14:00:00', end_time: '16:00:00', room: 'Lab 2', subject: demoSubjects[4], lecturer: { id: '00000000-0000-4000-8000-000000000003', full_name: 'Ms. Kavita Iyer' } },
  { id: '11000000-0000-4000-8000-000000000004', subject_id: demoSubjects[2].id, division_id: demoDivision.id, batch_id: null, lecturer_id: '00000000-0000-4000-8000-000000000002', weekday: 2, start_time: '09:30:00', end_time: '10:30:00', room: '302', subject: demoSubjects[2], lecturer: { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao' } },
  { id: '11000000-0000-4000-8000-000000000005', subject_id: demoSubjects[3].id, division_id: demoDivision.id, batch_id: null, lecturer_id: '00000000-0000-4000-8000-000000000002', weekday: 3, start_time: '10:00:00', end_time: '11:00:00', room: '305', subject: demoSubjects[3], lecturer: { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao' } },
];

export const demoTimetableChanges: TimetableChange[] = [
  {
    id: '12000000-0000-4000-8000-000000000001',
    slot_id: demoTimetableSlots[2].id,
    on_date: '2026-11-10',
    new_room: 'Lab 3',
    new_start: '15:00:00',
    new_end: '17:00:00',
    cancelled: false,
    note: 'A1 Web Technology Lab shifted to Lab 3.',
    posted_by: '00000000-0000-4000-8000-000000000003',
    created_at: '2026-11-06T08:30:00.000Z',
  },
];

export const demoAnnouncements: Announcement[] = [
  {
    id: '13000000-0000-4000-8000-000000000001',
    author_id: '00000000-0000-4000-8000-000000000002',
    title: 'Monday lab moved to Lab 3',
    body: 'Web Technology Lab for A1 will run 3–5 PM in Lab 3 on 10 Nov. Bring your own laptop charger.',
    division_id: demoDivision.id,
    batch_id: demoBatches[0].id,
    created_at: '2026-11-06T08:35:00.000Z',
    author: { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao', role: 'lecturer' },
  },
  {
    id: '13000000-0000-4000-8000-000000000002',
    author_id: '00000000-0000-4000-8000-000000000004',
    title: 'Placement drive pre-registration',
    body: 'Log your interest before Friday. Updated resume and one project link required.',
    division_id: demoDivision.id,
    batch_id: null,
    created_at: '2026-11-05T15:10:00.000Z',
    author: { id: '00000000-0000-4000-8000-000000000004', full_name: 'Neha Kulkarni', role: 'cr' },
  },
];

export const demoDocuments: Document[] = [
  { id: '14000000-0000-4000-8000-000000000001', uploader_id: '00000000-0000-4000-8000-000000000005', subject_id: demoSubjects[0].id, board_id: demoBoards[0].id, type: 'notes', title: 'Web Technology — Unit 2 MVC Notes', file_path: 'documents/demo/web-mvc.pdf', division_id: demoDivision.id, batch_id: null, status: 'approved', approved_by: '00000000-0000-4000-8000-000000000002', created_at: '2026-11-03T10:00:00.000Z', subject: demoSubjects[0], board: demoBoards[0], uploader: { id: '00000000-0000-4000-8000-000000000005', full_name: 'Aarav Shah' }, tags: ['exam', 'mvc'] },
  { id: '14000000-0000-4000-8000-000000000002', uploader_id: '00000000-0000-4000-8000-000000000006', subject_id: demoSubjects[1].id, board_id: demoBoards[0].id, type: 'pyq', title: 'Database Systems PYQ 2025 with solutions', file_path: 'documents/demo/db-pyq.pdf', division_id: demoDivision.id, batch_id: null, status: 'approved', approved_by: '00000000-0000-4000-8000-000000000004', created_at: '2026-11-02T10:00:00.000Z', subject: demoSubjects[1], board: demoBoards[0], uploader: { id: '00000000-0000-4000-8000-000000000006', full_name: 'Ishita Nair' }, tags: ['pyq', 'database'] },
  { id: '14000000-0000-4000-8000-000000000003', uploader_id: '00000000-0000-4000-8000-000000000007', subject_id: demoSubjects[4].id, board_id: demoBoards[2].id, type: 'practical_manual', title: 'Web Technology Lab Manual Observations', file_path: 'documents/demo/web-lab.pdf', division_id: demoDivision.id, batch_id: demoBatches[0].id, status: 'pending', approved_by: null, created_at: '2026-11-06T09:00:00.000Z', subject: demoSubjects[4], board: demoBoards[2], uploader: { id: '00000000-0000-4000-8000-000000000007', full_name: 'Rohan Mehta' }, tags: ['practical'] },
];

export const demoPrintJobs: PrintJob[] = [
  {
    id: '15000000-0000-4000-8000-000000000001',
    leader_id: '00000000-0000-4000-8000-000000000004',
    collector_id: '00000000-0000-4000-8000-000000000008',
    division_id: demoDivision.id,
    file_path: 'print-files/demo/project-report.pdf',
    copies: 30,
    color: false,
    split: 'equal',
    deadline: '2026-11-12T10:00:00.000Z',
    status: 'confirmed',
    total_amount: 1200,
    snap2doc_job_id: null,
    created_at: '2026-11-05T12:00:00.000Z',
    leader: { id: '00000000-0000-4000-8000-000000000004', full_name: 'Neha Kulkarni' },
    collector: { id: '00000000-0000-4000-8000-000000000008', full_name: 'Sneha Patil', upi_id: 'sneha@upi' },
    member_count: 6,
    collected_amount: 400,
    confirmed_count: 2,
  },
];

export const demoPrintJobMembers: PrintJobMember[] = [
  { id: '16000000-0000-4000-8000-000000000001', job_id: demoPrintJobs[0].id, student_id: '00000000-0000-4000-8000-000000000005', pages: 40, amount: 200, student: { id: '00000000-0000-4000-8000-000000000005', full_name: 'Aarav Shah' } },
  { id: '16000000-0000-4000-8000-000000000002', job_id: demoPrintJobs[0].id, student_id: '00000000-0000-4000-8000-000000000006', pages: 40, amount: 200, student: { id: '00000000-0000-4000-8000-000000000006', full_name: 'Ishita Nair' } },
  { id: '16000000-0000-4000-8000-000000000003', job_id: demoPrintJobs[0].id, student_id: '00000000-0000-4000-8000-000000000007', pages: 40, amount: 200, student: { id: '00000000-0000-4000-8000-000000000007', full_name: 'Rohan Mehta' } },
  { id: '16000000-0000-4000-8000-000000000004', job_id: demoPrintJobs[0].id, student_id: '00000000-0000-4000-8000-000000000008', pages: 40, amount: 200, student: { id: '00000000-0000-4000-8000-000000000008', full_name: 'Sneha Patil' } },
  { id: '16000000-0000-4000-8000-000000000005', job_id: demoPrintJobs[0].id, student_id: '00000000-0000-4000-8000-000000000004', pages: 40, amount: 200, student: { id: '00000000-0000-4000-8000-000000000004', full_name: 'Neha Kulkarni' } },
  { id: '16000000-0000-4000-8000-000000000006', job_id: demoPrintJobs[0].id, student_id: '00000000-0000-4000-8000-000000000002', pages: 40, amount: 200, student: { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao' } },
];

export const demoPayments: Payment[] = [
  { id: '17000000-0000-4000-8000-000000000001', member_id: demoPrintJobMembers[0].id, method: 'upi', amount_paid: 200, txn_id: 'UPI123456', proof_path: null, status: 'confirmed', confirmed_by: '00000000-0000-4000-8000-000000000004', confirmed_at: '2026-11-06T06:20:00.000Z', created_at: '2026-11-06T06:00:00.000Z' },
  { id: '17000000-0000-4000-8000-000000000002', member_id: demoPrintJobMembers[1].id, method: 'cash', amount_paid: 200, txn_id: null, proof_path: null, status: 'cash_promised', confirmed_by: null, confirmed_at: null, created_at: '2026-11-06T06:40:00.000Z' },
  { id: '17000000-0000-4000-8000-000000000003', member_id: demoPrintJobMembers[2].id, method: 'upi', amount_paid: 200, txn_id: 'UPI789012', proof_path: null, status: 'awaiting_check', confirmed_by: null, confirmed_at: null, created_at: '2026-11-06T07:10:00.000Z' },
];

export const demoPaymentLog: PaymentLogEntry[] = [
  { id: '18000000-0000-4000-8000-000000000001', payment_id: demoPayments[0].id, action: 'submitted_upi', amount: 200, method: 'upi', by_user: '00000000-0000-4000-8000-000000000005', note: null, at: '2026-11-06T06:00:00.000Z' },
  { id: '18000000-0000-4000-8000-000000000002', payment_id: demoPayments[0].id, action: 'confirmed', amount: 200, method: 'upi', by_user: '00000000-0000-4000-8000-000000000004', note: null, at: '2026-11-06T06:20:00.000Z' },
  { id: '18000000-0000-4000-8000-000000000003', payment_id: demoPayments[1].id, action: 'cash_promised', amount: 200, method: 'cash', by_user: '00000000-0000-4000-8000-000000000006', note: null, at: '2026-11-06T06:40:00.000Z' },
  { id: '18000000-0000-4000-8000-000000000004', payment_id: demoPayments[2].id, action: 'submitted_upi', amount: 200, method: 'upi', by_user: '00000000-0000-4000-8000-000000000007', note: null, at: '2026-11-06T07:10:00.000Z' },
];

export const demoDoubts: Doubt[] = [
  { id: '19000000-0000-4000-8000-000000000001', asker_id: '00000000-0000-4000-8000-000000000005', subject_id: demoSubjects[1].id, body: 'Why does normalization to 3NF remove transitive dependency but not all redundancy?', answer: '3NF removes non-key attributes depending on non-key attributes. Redundancy that comes from joins can still remain, so compare the relation after decomposition.', answered_by: '00000000-0000-4000-8000-000000000002', created_at: '2026-11-05T11:00:00.000Z', subject: demoSubjects[1], asker: { id: '00000000-0000-4000-8000-000000000005', full_name: 'Aarav Shah' }, answerer: { id: '00000000-0000-4000-8000-000000000002', full_name: 'Dr. Arjun Rao', role: 'lecturer' } },
];

export const demoNotifications: Notification[] = [
  { id: '1a000000-0000-4000-8000-000000000001', user_id: '00000000-0000-4000-8000-000000000005', title: 'Lab shifted to Lab 3', body: 'A1 Web Technology Lab moved to Lab 3 on 10 Nov.', link: '/timetable', read: false, created_at: '2026-11-06T08:35:00.000Z' },
  { id: '1a000000-0000-4000-8000-000000000002', user_id: '00000000-0000-4000-8000-000000000005', title: 'Payment confirmed', body: 'Your ₹200 print payment was confirmed.', link: '/print/15000000-0000-4000-8000-000000000001', read: false, created_at: '2026-11-06T06:20:00.000Z' },
];
