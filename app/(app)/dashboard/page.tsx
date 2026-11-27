import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { ROLE_STEP, STATUS_LABEL, TYPE_LABEL } from "@/lib/roles";
import { attention } from "@/lib/priority";

const TONE = {
  red: "bg-red-100 text-red-800",
  amber: "bg-amber-100 text-amber-800",
  gray: "bg-slate-100 text-slate-700",
} as const;

export default async function Dashboard() {
  const user = await requireUser();
  const myStep = ROLE_STEP[user.role];

  const all = await prisma.application.findMany();
  const pending = all.filter((a) => ["INTAKE", "VERIFICATION", "DECISION"].includes(a.status));

  const queue = all
    .filter((a) => a.status === myStep)
    .map((a) => ({ app: a, att: attention(a) }))
    .sort((x, y) => x.att.rank - y.att.rank || x.app.dueAt.getTime() - y.app.dueAt.getTime());

  const stats = [
    { label: "In your queue", value: queue.length },
    { label: "Overdue in your queue", value: queue.filter((q) => q.att.rank === 0).length },
    { label: "Returned to you", value: queue.filter((q) => q.app.wasReturned).length },
    { label: "Pending across office", value: pending.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Your queue: {STATUS_LABEL[myStep]}</h1>
        <p className="text-sm text-slate-600">Sorted so the files that need attention first are at the top.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-3xl font-semibold text-slate-900">{s.value}</p>
            <p className="text-sm text-slate-600">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        {queue.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-600">Nothing waiting for you. All caught up.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Village / Survey No.</th>
                <th className="px-4 py-3">Needs attention</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queue.map(({ app, att }) => (
                <tr key={app.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{app.refNo}</td>
                  <td className="px-4 py-3">{TYPE_LABEL[app.mutationType]}</td>
                  <td className="px-4 py-3">{app.applicantName}</td>
                  <td className="px-4 py-3">{app.village} / {app.surveyNo}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${TONE[att.tone]}`}>{att.label}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/applications/${app.id}`} className="font-medium text-emerald-700 hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
