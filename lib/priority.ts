const DAY = 86_400_000;

export type Attention = {
  rank: number; // lower = needs attention sooner
  label: string;
  tone: "red" | "amber" | "gray";
  daysLeft: number;
};

// Decides what needs attention first: overdue, then returned, then due soon, then the rest.
export function attention(app: { dueAt: Date; wasReturned: boolean }): Attention {
  const daysLeft = Math.ceil((app.dueAt.getTime() - Date.now()) / DAY);
  if (daysLeft < 0) return { rank: 0, label: `Overdue by ${-daysLeft} days`, tone: "red", daysLeft };
  if (app.wasReturned) return { rank: 1, label: "Returned for rework", tone: "amber", daysLeft };
  if (daysLeft <= 5) return { rank: 2, label: `Due in ${daysLeft} days`, tone: "amber", daysLeft };
  return { rank: 3, label: `${daysLeft} days left`, tone: "gray", daysLeft };
}
