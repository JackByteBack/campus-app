import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  demoAnnouncements,
  demoBoards,
  demoBatches,
  demoDivisions,
  demoDocuments,
  demoDoubts,
  demoNotifications,
  demoPaymentLog,
  demoPayments,
  demoPrintJobMembers,
  demoPrintJobs,
  demoProfiles,
  demoSubjects,
  demoTimetableChanges,
  demoTimetableSlots,
} from '@/lib/demo-data';
import { splitCost } from '@/lib/split';
import { isDemoMode, supabase } from '@/lib/supabase';
import type {
  Announcement,
  Batch,
  Board,
  Division,
  Document,
  DocumentType,
  Doubt,
  Notification,
  Payment,
  PaymentLogEntry,
  PaymentMethod,
  PaymentStatus,
  PrintJob,
  PrintJobMember,
  PrintStatus,
  Profile,
  Subject,
  TimetableChange,
  TimetableSlot,
  UserRole,
  ApprovalStatus,
} from '@/lib/types';

type MemberInput = { studentId: string; pages: number | null };

type CreatePrintJobInput = {
  filePath: string;
  fileName: string;
  copies: number;
  color: boolean;
  split: 'equal' | 'per_student';
  collectorId: string;
  deadline: string | null;
  members: MemberInput[];
  ratePerPage: number;
  totalAmount: number;
};

type AnnouncementInput = {
  title: string;
  body: string;
  batchId: string | null;
};

type ChangeInput = {
  slotId: string;
  onDate: string;
  newRoom: string | null;
  newStart: string | null;
  newEnd: string | null;
  cancelled: boolean;
  note: string;
};

type DocumentInput = {
  title: string;
  type: DocumentType;
  subjectId: string | null;
  boardId: string | null;
  fileName: string;
  filePath: string | null;
  tags: string[];
  batchId: string | null;
};

export type CampusState = {
  profile: Profile | null;
  profiles: Profile[];
  divisions: Division[];
  batches: Batch[];
  subjects: Subject[];
  boards: Board[];
  slots: TimetableSlot[];
  changes: TimetableChange[];
  announcements: Announcement[];
  documents: Document[];
  printJobs: PrintJob[];
  printMembers: PrintJobMember[];
  payments: Payment[];
  paymentLog: PaymentLogEntry[];
  doubts: Doubt[];
  notifications: Notification[];
  feedbackCount: number;
  isRefreshing: boolean;
  error: string | null;
  hydrated: boolean;

  setHydrated: (value: boolean) => void;
  signInDemo: (role: UserRole) => void;
  signOut: () => Promise<void>;
  refreshRemote: () => Promise<void>;
  completeOnboarding: (divisionId: string, batchId: string | null, upiId: string) => Promise<void>;
  createAnnouncement: (input: AnnouncementInput) => Promise<void>;
  createTimetableChange: (input: ChangeInput) => Promise<void>;
  uploadDocument: (input: DocumentInput) => Promise<void>;
  reviewDocument: (documentId: string, status: ApprovalStatus) => Promise<void>;
  createPrintJob: (input: CreatePrintJobInput) => Promise<string | null>;
  submitPayment: (memberId: string, method: PaymentMethod, amount: number, txnId: string) => Promise<void>;
  confirmPayment: (paymentId: string, approved: boolean, note?: string) => Promise<void>;
  setPrintJobStatus: (jobId: string, status: PrintStatus) => Promise<void>;
  askDoubt: (subjectId: string | null, body: string) => Promise<void>;
  answerDoubt: (doubtId: string, answer: string) => Promise<void>;
  submitFeedback: (body: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  upsertDivision: (division: Omit<Division, 'id'> & { id?: string }) => Promise<void>;
  upsertBatch: (batch: Omit<Batch, 'id'> & { id?: string }) => Promise<void>;
  upsertSubject: (subject: Omit<Subject, 'id'> & { id?: string }) => Promise<void>;
  adminSetProfile: (profileId: string, role: UserRole, divisionId: string | null, batchId: string | null, upiId: string | null) => Promise<void>;
};

const empty = {
  profile: null,
  profiles: [] as Profile[],
  divisions: [] as Division[],
  batches: [] as Batch[],
  subjects: [] as Subject[],
  boards: [] as Board[],
  slots: [] as TimetableSlot[],
  changes: [] as TimetableChange[],
  announcements: [] as Announcement[],
  documents: [] as Document[],
  printJobs: [] as PrintJob[],
  printMembers: [] as PrintJobMember[],
  payments: [] as Payment[],
  paymentLog: [] as PaymentLogEntry[],
  doubts: [] as Doubt[],
  notifications: [] as Notification[],
  feedbackCount: 0,
};

const demoSeed = {
  profile: null,
  profiles: demoProfiles,
  divisions: demoDivisions,
  batches: demoBatches,
  subjects: demoSubjects,
  boards: demoBoards,
  slots: demoTimetableSlots,
  changes: demoTimetableChanges,
  announcements: demoAnnouncements,
  documents: demoDocuments,
  printJobs: demoPrintJobs,
  printMembers: demoPrintJobMembers,
  payments: demoPayments,
  paymentLog: demoPaymentLog,
  doubts: demoDoubts,
  notifications: demoNotifications,
  feedbackCount: 0,
};

const appStorage = Platform.OS === 'web'
  ? createJSONStorage(() => ({
      getItem: (name: string) => window.localStorage.getItem(name),
      setItem: (name: string, value: string) => { window.localStorage.setItem(name, value); },
      removeItem: (name: string) => { window.localStorage.removeItem(name); },
    }))
  : createJSONStorage(() => AsyncStorage);

const initial = isDemoMode ? demoSeed : empty;

function localId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function byCreatedDesc<T extends { created_at: string }>(items: T[]) {
  return [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

function firstRole(profiles: Profile[], role: UserRole) {
  return profiles.find((profile) => profile.role === role) ?? profiles[0] ?? null;
}

export const useCampusStore = create<CampusState>()(
  persist(
    (set, get) => ({
      ...initial,
      isRefreshing: false,
      error: null,
      hydrated: false,

      setHydrated(value) {
        set({ hydrated: value });
      },

      signInDemo(role) {
        const profile = firstRole(get().profiles, role);
        set({ profile, error: null });
      },

      async signOut() {
        if (supabase) {
          await supabase.auth.signOut();
        }
        set({ profile: null, error: null });
      },

      async refreshRemote() {
        if (!supabase) return;
        set({ isRefreshing: true, error: null });
        try {
          const [sessionResult] = await Promise.all([supabase.auth.getSession()]);
          const userId = sessionResult.data.session?.user.id;
          if (!userId) {
            set({ profile: null, isRefreshing: false });
            return;
          }
          const [profile, profiles, divisions, batches, subjects, boards, slots, changes, announcements, documents, printJobs, printMembers, payments, paymentLog, doubts, notifications] = await Promise.all([
            supabase.from('profiles').select('*').eq('id', userId).single(),
            supabase.from('public_profiles').select('*'),
            supabase.from('divisions').select('*').order('year').order('name'),
            supabase.from('batches').select('*').order('name'),
            supabase.from('subjects').select('*').order('name'),
            supabase.from('boards').select('*').order('sort_order'),
            supabase.from('timetable_slots').select('*, subject:subjects(*)').order('weekday').order('start_time'),
            supabase.from('timetable_changes').select('*').order('created_at', { ascending: false }),
            supabase.from('announcements').select('*').order('created_at', { ascending: false }),
            supabase.from('documents').select('*, subject:subjects(*), board:boards(*)').order('created_at', { ascending: false }),
            supabase.from('print_jobs').select('*').order('created_at', { ascending: false }),
            supabase.from('print_job_members').select('*').order('created_at'),
            supabase.from('payments').select('*').order('created_at', { ascending: false }),
            supabase.from('payment_log').select('*').order('at', { ascending: false }),
            supabase.from('doubts').select('*, subject:subjects(*)').order('created_at', { ascending: false }),
            supabase.from('notifications').select('*').order('created_at', { ascending: false }),
          ]);

          const failed = [profile, profiles, divisions, batches, subjects, boards, slots, changes, announcements, documents, printJobs, printMembers, payments, paymentLog, doubts, notifications].find((result) => 'error' in result && result.error);
          if (failed && 'error' in failed && failed.error) throw failed.error;

          set({
            profile: profile.data as Profile,
            profiles: (profiles.data ?? []) as Profile[],
            divisions: (divisions.data ?? []) as Division[],
            batches: (batches.data ?? []) as Batch[],
            subjects: (subjects.data ?? []) as Subject[],
            boards: (boards.data ?? []) as Board[],
            slots: (slots.data ?? []) as TimetableSlot[],
            changes: (changes.data ?? []) as TimetableChange[],
            announcements: (announcements.data ?? []) as Announcement[],
            documents: (documents.data ?? []) as Document[],
            printJobs: (printJobs.data ?? []) as PrintJob[],
            printMembers: (printMembers.data ?? []) as PrintJobMember[],
            payments: (payments.data ?? []) as Payment[],
            paymentLog: (paymentLog.data ?? []) as unknown as PaymentLogEntry[],
            doubts: (doubts.data ?? []) as Doubt[],
            notifications: (notifications.data ?? []) as Notification[],
            isRefreshing: false,
          });
        } catch (error) {
          set({ isRefreshing: false, error: error instanceof Error ? error.message : 'Could not load app data' });
        }
      },

      async completeOnboarding(divisionId, batchId, upiId) {
        const cleanUpi = upiId.trim();
        if (supabase) {
          const { error } = await supabase.rpc('complete_onboarding', { p_division_id: divisionId, p_batch_id: batchId });
          if (error) throw new Error(error.message);
          if (cleanUpi) {
            const result = await supabase.rpc('update_my_upi', { p_upi_id: cleanUpi });
            if (result.error) throw new Error(result.error.message);
          }
          await get().refreshRemote();
          return;
        }
        set((state) => ({
          profile: state.profile ? { ...state.profile, division_id: divisionId, batch_id: batchId, upi_id: cleanUpi || null } : null,
          profiles: state.profiles.map((item) => item.id === state.profile?.id ? { ...item, division_id: divisionId, batch_id: batchId, upi_id: cleanUpi || null } : item),
        }));
      },

      async createAnnouncement(input) {
        const current = get().profile;
        if (!current) throw new Error('Sign in first');
        if (supabase) {
          const { error } = await supabase.from('announcements').insert({
            author_id: current.id,
            title: input.title.trim(),
            body: input.body.trim(),
            division_id: current.division_id,
            batch_id: input.batchId,
          });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const announcement: Announcement = {
          id: localId('announcement'),
          author_id: current.id,
          title: input.title.trim(),
          body: input.body.trim(),
          division_id: current.division_id ?? '11111111-1111-4111-8111-111111111111',
          batch_id: input.batchId,
          created_at: nowIso(),
          author: { id: current.id, full_name: current.full_name, role: current.role },
        };
        set((state) => ({
          announcements: byCreatedDesc([announcement, ...state.announcements]),
          notifications: [
            ...state.profiles
              .filter((person) => person.role !== 'admin' && person.division_id === announcement.division_id && (!announcement.batch_id || person.batch_id === announcement.batch_id) && person.id !== current.id)
              .map((person) => ({
                id: localId('notification'),
                user_id: person.id,
                title: announcement.title,
                body: announcement.body.slice(0, 180),
                link: '/',
                read: false,
                created_at: announcement.created_at,
              })),
            ...state.notifications,
          ],
        }));
      },

      async createTimetableChange(input) {
        const current = get().profile;
        if (!current) throw new Error('Sign in first');
        if (supabase) {
          const { error } = await supabase.from('timetable_changes').insert({
            slot_id: input.slotId,
            on_date: input.onDate,
            new_room: input.newRoom,
            new_start: input.newStart,
            new_end: input.newEnd,
            cancelled: input.cancelled,
            note: input.note.trim(),
            posted_by: current.id,
          });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const change: TimetableChange = {
          id: localId('change'),
          slot_id: input.slotId,
          on_date: input.onDate,
          new_room: input.newRoom,
          new_start: input.newStart,
          new_end: input.newEnd,
          cancelled: input.cancelled,
          note: input.note.trim(),
          posted_by: current.id,
          created_at: nowIso(),
        };
        const slot = get().slots.find((item) => item.id === input.slotId);
        set((state) => ({
          changes: byCreatedDesc([change, ...state.changes]),
          notifications: [
            ...state.profiles
              .filter((person) => person.division_id === slot?.division_id && (!slot.batch_id || person.batch_id === slot.batch_id) && person.id !== current.id)
              .map((person) => ({
                id: localId('notification'),
                user_id: person.id,
                title: input.cancelled ? 'Timetable cancelled' : 'Timetable updated',
                body: input.note.trim(),
                link: '/timetable',
                read: false,
                created_at: change.created_at,
              })),
            ...state.notifications,
          ],
        }));
      },

      async uploadDocument(input) {
        const current = get().profile;
        if (!current) throw new Error('Sign in first');
        const filePath = input.filePath ?? `${current.division_id ?? 'unassigned'}/${current.id}/${Date.now()}-${input.fileName}`;
        if (supabase) {
          const { error } = await supabase.from('documents').insert({
            uploader_id: current.id,
            subject_id: input.subjectId,
            board_id: input.boardId,
            type: input.type,
            title: input.title.trim(),
            file_path: filePath,
            division_id: current.division_id,
            batch_id: input.batchId,
            status: 'pending',
          });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const document: Document = {
          id: localId('document'),
          uploader_id: current.id,
          subject_id: input.subjectId,
          board_id: input.boardId,
          type: input.type,
          title: input.title.trim(),
          file_path: filePath,
          division_id: current.division_id,
          batch_id: input.batchId,
          status: 'pending',
          approved_by: null,
          created_at: nowIso(),
          subject: get().subjects.find((item) => item.id === input.subjectId) ?? null,
          board: get().boards.find((item) => item.id === input.boardId) ?? null,
          uploader: { id: current.id, full_name: current.full_name },
          tags: input.tags,
        };
        set((state) => ({ documents: byCreatedDesc([document, ...state.documents]) }));
      },

      async reviewDocument(documentId, status) {
        if (status !== 'approved' && status !== 'rejected') throw new Error('Invalid review status');
        if (supabase) {
          const { error } = await supabase.rpc('review_document', { p_document_id: documentId, p_status: status });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const reviewerId = get().profile?.id ?? null;
        set((state) => ({
          documents: state.documents.map((document) => document.id === documentId ? { ...document, status, approved_by: reviewerId } : document),
        }));
      },

      async createPrintJob(input) {
        const current = get().profile;
        if (!current) throw new Error('Sign in first');
        const split = splitCost({
          total: input.totalAmount,
          members: input.members.map((member) => ({ id: member.studentId, pages: member.pages })),
          ratePerPage: input.ratePerPage,
          mode: input.split,
        });
        const amountByStudent = new Map(split.map((item) => [item.id, item.amount]));

        if (supabase) {
          const { data: job, error: jobError } = await supabase.from('print_jobs').insert({
            leader_id: current.id,
            collector_id: input.collectorId,
            division_id: current.division_id,
            file_path: input.filePath,
            copies: input.copies,
            color: input.color,
            split: input.split,
            deadline: input.deadline,
            status: 'draft',
            total_amount: input.totalAmount,
          }).select().single();
          if (jobError) throw new Error(jobError.message);
          const members = input.members.map((member) => ({
            job_id: job.id,
            student_id: member.studentId,
            pages: member.pages,
            amount: amountByStudent.get(member.studentId) ?? 0,
          }));
          const { error: memberError } = await supabase.from('print_job_members').insert(members);
          if (memberError) throw new Error(memberError.message);
          await get().refreshRemote();
          return job.id as string;
        }

        const jobId = localId('job');
        const now = nowIso();
        const collector = get().profiles.find((item) => item.id === input.collectorId);
        const job: PrintJob = {
          id: jobId,
          leader_id: current.id,
          collector_id: input.collectorId,
          division_id: current.division_id,
          file_path: input.filePath,
          copies: input.copies,
          color: input.color,
          split: input.split,
          deadline: input.deadline,
          status: 'draft',
          total_amount: input.totalAmount,
          snap2doc_job_id: null,
          created_at: now,
          leader: { id: current.id, full_name: current.full_name },
          collector: collector ? { id: collector.id, full_name: collector.full_name, upi_id: collector.upi_id } : null,
          member_count: input.members.length,
          collected_amount: 0,
          confirmed_count: 0,
        };
        const members: PrintJobMember[] = input.members.map((member) => {
          const profile = get().profiles.find((item) => item.id === member.studentId);
          return {
            id: localId('member'),
            job_id: jobId,
            student_id: member.studentId,
            pages: member.pages,
            amount: amountByStudent.get(member.studentId) ?? 0,
            student: profile ? { id: profile.id, full_name: profile.full_name } : null,
          };
        });
        set((state) => ({ printJobs: [job, ...state.printJobs], printMembers: [...members, ...state.printMembers] }));
        return jobId;
      },

      async submitPayment(memberId, method, amount, txnId) {
        if (amount <= 0) throw new Error('Amount must be greater than zero');
        if (supabase) {
          const { error } = await supabase.rpc('submit_payment', {
            p_member_id: memberId,
            p_method: method,
            p_amount: amount,
            p_txn_id: txnId.trim() || null,
            p_proof_path: null,
          });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const status: PaymentStatus = method === 'cash' ? 'cash_promised' : txnId.trim() ? 'awaiting_check' : 'pending';
        const payment: Payment = {
          id: localId('payment'),
          member_id: memberId,
          method,
          amount_paid: amount,
          txn_id: txnId.trim() || null,
          proof_path: null,
          status,
          confirmed_by: null,
          confirmed_at: null,
          created_at: nowIso(),
        };
        const actor = get().profile;
        const entry: PaymentLogEntry = {
          id: localId('log'),
          payment_id: payment.id,
          action: `submitted_${method}`,
          amount,
          method,
          by_user: actor?.id ?? null,
          note: null,
          at: payment.created_at,
        };
        set((state) => ({ payments: [payment, ...state.payments], paymentLog: [entry, ...state.paymentLog] }));
      },

      async confirmPayment(paymentId, approved, note) {
        if (supabase) {
          const { error } = await supabase.rpc('confirm_payment', { p_payment_id: paymentId, p_approved: approved, p_note: note ?? null });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const actor = get().profile;
        if (!actor) throw new Error('Sign in first');
        set((state) => {
          const payment = state.payments.find((item) => item.id === paymentId);
          if (!payment) throw new Error('Payment not found');
          if (payment.member_id && state.printMembers.find((member) => member.id === payment.member_id)?.student_id === actor.id) {
            throw new Error('You cannot confirm your own payment');
          }
          const status: PaymentStatus = approved ? 'confirmed' : 'rejected';
          const updatedPayments = state.payments.map((item) => item.id === paymentId ? { ...item, status, confirmed_by: actor.id, confirmed_at: nowIso() } : item);
          const confirmedDelta = approved ? payment.amount_paid : 0;
          const updatedJobs = state.printJobs.map((job) => {
            const member = state.printMembers.find((item) => item.id === payment.member_id);
            if (!member || member.job_id !== job.id) return job;
            return {
              ...job,
              collected_amount: (job.collected_amount ?? 0) + confirmedDelta,
              confirmed_count: (job.confirmed_count ?? 0) + (approved ? 1 : 0),
            };
          });
          const entry: PaymentLogEntry = {
            id: localId('log'),
            payment_id: paymentId,
            action: approved ? 'confirmed' : 'rejected',
            amount: payment.amount_paid,
            method: payment.method,
            by_user: actor.id,
            note: note ?? null,
            at: nowIso(),
          };
          return { payments: updatedPayments, printJobs: updatedJobs, paymentLog: [entry, ...state.paymentLog] };
        });
      },

      async setPrintJobStatus(jobId, status) {
        if (supabase) {
          const { error } = await supabase.from('print_jobs').update({ status, closed_at: status === 'closed' ? nowIso() : undefined }).eq('id', jobId);
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        set((state) => ({ printJobs: state.printJobs.map((job) => job.id === jobId ? { ...job, status } : job) }));
      },

      async askDoubt(subjectId, body) {
        const current = get().profile;
        if (!current) throw new Error('Sign in first');
        if (supabase) {
          const { error } = await supabase.from('doubts').insert({ asker_id: current.id, subject_id: subjectId, body: body.trim() });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const doubt: Doubt = {
          id: localId('doubt'),
          asker_id: current.id,
          subject_id: subjectId,
          body: body.trim(),
          answer: null,
          answered_by: null,
          created_at: nowIso(),
          subject: get().subjects.find((item) => item.id === subjectId) ?? null,
          asker: { id: current.id, full_name: current.full_name },
        };
        set((state) => ({ doubts: byCreatedDesc([doubt, ...state.doubts]) }));
      },

      async answerDoubt(doubtId, answer) {
        if (answer.trim().length < 2) throw new Error('Answer is too short');
        if (supabase) {
          const { error } = await supabase.rpc('answer_doubt', { p_doubt_id: doubtId, p_answer: answer });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        const current = get().profile;
        set((state) => ({
          doubts: state.doubts.map((doubt) => doubt.id === doubtId ? { ...doubt, answer: answer.trim(), answered_by: current?.id ?? null, answerer: current ? { id: current.id, full_name: current.full_name, role: current.role } : null } : doubt),
        }));
      },

      async submitFeedback(body) {
        const current = get().profile;
        const clean = body.trim();
        if (clean.length < 3) throw new Error('Feedback is too short');
        if (supabase) {
          const { error } = await supabase.from('feedback').insert({ division_id: current?.division_id ?? null, body: clean });
          if (error) throw new Error(error.message);
          set((state) => ({ feedbackCount: state.feedbackCount + 1 }));
          return;
        }
        set((state) => ({ feedbackCount: state.feedbackCount + 1 }));
      },

      async markNotificationRead(notificationId) {
        if (supabase) {
          const { error } = await supabase.rpc('mark_notification_read', { p_notification_id: notificationId });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        set((state) => ({ notifications: state.notifications.map((item) => item.id === notificationId ? { ...item, read: true } : item) }));
      },

      async upsertDivision(division) {
        if (supabase) {
          const payload = { department: division.department, year: division.year, name: division.name };
          const query = division.id
            ? supabase.from('divisions').update(payload).eq('id', division.id)
            : supabase.from('divisions').insert(payload);
          const { error } = await query;
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        set((state) => {
          const id = division.id ?? localId('division');
          const next = { ...division, id };
          const exists = state.divisions.some((item) => item.id === id);
          return { divisions: exists ? state.divisions.map((item) => item.id === id ? next : item) : [...state.divisions, next] };
        });
      },

      async upsertBatch(batch) {
        if (supabase) {
          const payload = { division_id: batch.division_id, name: batch.name };
          const query = batch.id
            ? supabase.from('batches').update(payload).eq('id', batch.id)
            : supabase.from('batches').insert(payload);
          const { error } = await query;
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        set((state) => {
          const id = batch.id ?? localId('batch');
          const next = { ...batch, id };
          const exists = state.batches.some((item) => item.id === id);
          return { batches: exists ? state.batches.map((item) => item.id === id ? next : item) : [...state.batches, next] };
        });
      },

      async upsertSubject(subject) {
        if (supabase) {
          const payload = { name: subject.name, code: subject.code, division_id: subject.division_id };
          const query = subject.id
            ? supabase.from('subjects').update(payload).eq('id', subject.id)
            : supabase.from('subjects').insert(payload);
          const { error } = await query;
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        set((state) => {
          const id = subject.id ?? localId('subject');
          const next = { ...subject, id };
          const exists = state.subjects.some((item) => item.id === id);
          return { subjects: exists ? state.subjects.map((item) => item.id === id ? next : item) : [...state.subjects, next] };
        });
      },

      async adminSetProfile(profileId, role, divisionId, batchId, upiId) {
        if (supabase) {
          const current = get().profiles.find((item) => item.id === profileId);
          const { error } = await supabase.rpc('admin_set_profile', {
            p_profile_id: profileId,
            p_full_name: current?.full_name ?? 'Student',
            p_role: role,
            p_division_id: divisionId,
            p_batch_id: batchId,
            p_upi_id: upiId,
          });
          if (error) throw new Error(error.message);
          await get().refreshRemote();
          return;
        }
        set((state) => ({
          profiles: state.profiles.map((item) => item.id === profileId ? { ...item, role, division_id: divisionId, batch_id: batchId, upi_id: upiId } : item),
          profile: state.profile?.id === profileId ? { ...state.profile, role, division_id: divisionId, batch_id: batchId, upi_id: upiId } : state.profile,
        }));
      },
    }),
    {
      name: 'campus-app-demo-state-v2',
      storage: appStorage,
      partialize: (state) => ({ ...state, isRefreshing: false, error: null }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

export function useIsDemoMode() {
  return isDemoMode;
}
