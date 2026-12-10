export type SplitInput = {
  total: number;
  members: Array<{ id: string; pages?: number | null }>;
  ratePerPage?: number | null;
  mode: 'equal' | 'per_student';
};

export type SplitResult = { id: string; amount: number };

function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function splitCost({ total, members, ratePerPage, mode }: SplitInput): SplitResult[] {
  if (members.length === 0) return [];
  if (mode === 'equal') {
    const base = Math.floor((total * 100) / members.length) / 100;
    let allocated = 0;
    return members.map((member, index) => {
      const amount = index === members.length - 1 ? round2(total - allocated) : base;
      allocated = round2(allocated + amount);
      return { id: member.id, amount };
    });
  }

  const rate = ratePerPage ?? 0;
  const raw = members.map((member) => ({
    id: member.id,
    pages: Math.max(0, member.pages ?? 0),
  }));
  const rawTotal = raw.reduce((sum, item) => sum + item.pages * rate, 0);
  if (rawTotal <= 0 || total <= 0) {
    return members.map((member) => ({ id: member.id, amount: 0 }));
  }

  let allocated = 0;
  return raw.map((item, index) => {
    const ratio = (item.pages * rate) / rawTotal;
    const amount = index === raw.length - 1 ? round2(total - allocated) : round2(total * ratio);
    allocated = round2(allocated + amount);
    return { id: item.id, amount };
  });
}
