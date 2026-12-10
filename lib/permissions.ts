import type { Profile, TimetableSlot, UserRole } from './types';

const STAFF: UserRole[] = ['lecturer', 'practical_lecturer', 'admin'];
const APPROVERS: UserRole[] = ['cr', 'lecturer', 'practical_lecturer', 'admin'];

export function isStaff(role: UserRole) {
  return STAFF.includes(role);
}

export function canApprove(role: UserRole) {
  return APPROVERS.includes(role);
}

export function canPostAnnouncement(role: UserRole) {
  return STAFF.includes(role);
}

export function canManageCampus(role: UserRole) {
  return role === 'admin';
}

export function canSeeSlot(profile: Pick<Profile, 'role' | 'division_id' | 'batch_id'>, slot: Pick<TimetableSlot, 'division_id' | 'batch_id'>) {
  if (!profile.division_id && profile.role !== 'admin') return false;
  if (profile.role === 'admin') return true;
  if (slot.division_id !== profile.division_id) return false;
  return slot.batch_id === null || slot.batch_id === profile.batch_id;
}

export function canTargetBatch(
  profile: Pick<Profile, 'role' | 'division_id'>,
  targetDivisionId: string,
  targetBatchId: string | null,
) {
  if (profile.role === 'admin') return true;
  if (!profile.division_id || profile.division_id !== targetDivisionId) return false;
  if (profile.role === 'practical_lecturer') return targetBatchId !== null;
  return profile.role === 'lecturer';
}

export function canManagePrintJob(profile: Pick<Profile, 'id' | 'role'>, job: { leader_id: string; collector_id: string }) {
  return profile.id === job.leader_id || profile.id === job.collector_id || profile.role === 'admin';
}

export function canCreatePrintJob(role: UserRole) {
  return role === 'student' || role === 'cr';
}
