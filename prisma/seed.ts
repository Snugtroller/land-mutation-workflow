import { PrismaClient, Role, Status, MutationType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DAY = 86_400_000;
const ago = (d: number) => new Date(Date.now() - d * DAY);

type Flag = "NAME_MISMATCH" | "EXTENT_MISMATCH" | "MISSING_COOWNER_CONSENT" | "MISSING_ID";

type Row = {
  ref: string;
  type: MutationType;
  status: Status;
  age: number; // days since submission
  applicant: string;
  other: string;
  village: string;
  survey: string;
  extent: number;
  flags?: Flag[];
  returned?: string; // return reason, if the file was sent back
};

const rows: Row[] = [
  { ref: "MUT-2026-0101", type: "SALE", status: "INTAKE", age: 2, applicant: "Ramesh Gowda", other: "Siddappa Gowda", village: "Kyathanahalli", survey: "45/2", extent: 1.2 },
  { ref: "MUT-2026-0102", type: "SALE", status: "INTAKE", age: 35, applicant: "Lakshmi Devi", other: "Honnappa", village: "Hebbalu", survey: "112/1A", extent: 0.75 },
  { ref: "MUT-2026-0103", type: "INHERITANCE", status: "INTAKE", age: 5, applicant: "Mahadevappa", other: "Late Basavaiah", village: "Chikkahalli", survey: "78/3", extent: 2.0, flags: ["NAME_MISMATCH"] },
  { ref: "MUT-2026-0104", type: "SALE", status: "INTAKE", age: 8, applicant: "Suresh Kumar", other: "Rangegowda", village: "Doddakere", survey: "23/4", extent: 1.5, flags: ["EXTENT_MISMATCH"] },
  { ref: "MUT-2026-0105", type: "PARTITION", status: "INTAKE", age: 12, applicant: "Nagaraj", other: "Family of Late Thimmegowda", village: "Kyathanahalli", survey: "60/1", extent: 3.0, flags: ["MISSING_COOWNER_CONSENT"] },
  { ref: "MUT-2026-0106", type: "SALE", status: "VERIFICATION", age: 10, applicant: "Anitha Shetty", other: "Venkatesh", village: "Hosahalli", survey: "9/2", extent: 0.5 },
  { ref: "MUT-2026-0107", type: "INHERITANCE", status: "VERIFICATION", age: 33, applicant: "Puttaswamy", other: "Late Kempegowda", village: "Basavanapura", survey: "134/2", extent: 1.8 },
  { ref: "MUT-2026-0108", type: "SALE", status: "VERIFICATION", age: 15, applicant: "Geetha Bai", other: "Muniyappa", village: "Hebbalu", survey: "88/5", extent: 1.0, returned: "Tahsildar asked RI to confirm the possession of the buyer on site and attach a spot photograph." },
  { ref: "MUT-2026-0109", type: "GIFT", status: "VERIFICATION", age: 6, applicant: "Divya R", other: "Ramaiah", village: "Doddakere", survey: "31/1", extent: 0.9, flags: ["MISSING_ID"] },
  { ref: "MUT-2026-0110", type: "PARTITION", status: "VERIFICATION", age: 20, applicant: "Shivanna", other: "Family of Late Channaiah", village: "Chikkahalli", survey: "52/2", extent: 2.4, flags: ["MISSING_COOWNER_CONSENT"] },
  { ref: "MUT-2026-0111", type: "SALE", status: "DECISION", age: 18, applicant: "Prakash M", other: "Jayamma", village: "Hosahalli", survey: "17/3", extent: 1.1 },
  { ref: "MUT-2026-0112", type: "INHERITANCE", status: "DECISION", age: 29, applicant: "Savitramma", other: "Late Narasimhaiah", village: "Basavanapura", survey: "99/1", extent: 1.6 },
  { ref: "MUT-2026-0113", type: "SALE", status: "DECISION", age: 40, applicant: "Harish Gowda", other: "Byregowda", village: "Kyathanahalli", survey: "70/2", extent: 2.2, flags: ["NAME_MISMATCH"] },
  { ref: "MUT-2026-0114", type: "SALE", status: "APPROVED", age: 22, applicant: "Kavitha S", other: "Mallappa", village: "Hebbalu", survey: "5/1", extent: 0.6 },
  { ref: "MUT-2026-0115", type: "INHERITANCE", status: "REJECTED", age: 25, applicant: "Raju", other: "Late Eshwarappa", village: "Doddakere", survey: "41/6", extent: 1.3, flags: ["EXTENT_MISMATCH"] },
];

// Create the seeded text of each document, applying the flagged problems.
function buildDocuments(r: Row) {
  const f = r.flags ?? [];
  const recordOwner = f.includes("NAME_MISMATCH")
    ? r.other.replace("Basavaiah", "Basavaiah S/o Muniyappa").replace("Byregowda", "Byre Gowda")
    : r.other;
  const docExtent = f.includes("EXTENT_MISMATCH") ? +(r.extent - 0.25).toFixed(2) : r.extent;
  const applicantInDeed = f.includes("NAME_MISMATCH") && r.applicant === "Mahadevappa" ? "Mahadevaiah" : r.applicant;

  const docs: { type: string; content: string }[] = [
    {
      type: "RTC (Pahani)",
      content: `Village: ${r.village}. Survey No: ${r.survey}. Owner as per record: ${recordOwner}. Extent: ${r.extent} acres. Crop: Ragi. Last updated: 2019.`,
    },
  ];

  if (r.type === "SALE") {
    docs.push({
      type: "Registered Sale Deed",
      content: `Seller: ${r.other}. Buyer: ${applicantInDeed}. Survey No: ${r.survey}, ${r.village}. Extent sold: ${docExtent} acres. Registered at Sub-Registrar office.`,
    });
  } else if (r.type === "INHERITANCE") {
    docs.push({
      type: "Death Certificate",
      content: `Deceased: ${r.other.replace("Late ", "")}. Place: ${r.village}. Issued by Gram Panchayat.`,
    });
    docs.push({
      type: "Legal Heir Certificate",
      content: `Heir: ${applicantInDeed}, relation: son/daughter of deceased. Survey No: ${r.survey}. Extent: ${docExtent} acres.`,
    });
  } else if (r.type === "PARTITION") {
    docs.push({
      type: "Partition Deed",
      content: `Family partition of Survey No ${r.survey}, ${r.village}, total ${docExtent} acres. Signed by applicant ${r.applicant}.${
        f.includes("MISSING_COOWNER_CONSENT") ? " Signatures of two co-owners are not present." : " All co-owners have signed."
      }`,
    });
  } else {
    docs.push({
      type: "Registered Gift Deed",
      content: `Donor: ${r.other}. Donee: ${r.applicant}. Survey No: ${r.survey}, ${r.village}. Extent: ${docExtent} acres.`,
    });
  }

  if (!f.includes("MISSING_ID")) {
    docs.push({ type: "Applicant ID Proof (Aadhaar)", content: `Name: ${r.applicant}. Address: ${r.village}.` });
  }
  return docs;
}

async function main() {
  // Wipe in dependency order so the seed can be re-run.
  await prisma.aiSuggestion.deleteMany();
  await prisma.historyEvent.deleteMany();
  await prisma.stepRecord.deleteMany();
  await prisma.document.deleteMany();
  await prisma.application.deleteMany();
  await prisma.user.deleteMany();

  const hash = await bcrypt.hash("demo1234", 10);
  const [va, ri, tahsildar] = await Promise.all([
    prisma.user.create({ data: { name: "Geetha K (Village Accountant)", email: "va@demo.in", passwordHash: hash, role: Role.VA } }),
    prisma.user.create({ data: { name: "Manjunath R (Revenue Inspector)", email: "ri@demo.in", passwordHash: hash, role: Role.RI } }),
    prisma.user.create({ data: { name: "Dr. Shilpa N (Tahsildar)", email: "tahsildar@demo.in", passwordHash: hash, role: Role.TAHSILDAR } }),
  ]);

  for (const r of rows) {
    const submittedAt = ago(r.age);
    const app = await prisma.application.create({
      data: {
        refNo: r.ref,
        mutationType: r.type,
        applicantName: r.applicant,
        otherPartyName: r.other,
        village: r.village,
        hobli: "Kasaba",
        taluk: "Mandya",
        surveyNo: r.survey,
        declaredExtent: r.extent,
        status: r.status,
        wasReturned: !!r.returned,
        returnReason: r.returned ?? null,
        submittedAt,
        dueAt: new Date(submittedAt.getTime() + 30 * DAY),
        documents: { create: buildDocuments(r) },
      },
    });

    // Build a plausible history matching the current status.
    const events: Parameters<typeof prisma.historyEvent.create>[0]["data"][] = [
      { applicationId: app.id, action: "SUBMITTED", toStatus: "INTAKE", note: "Application received at Nada Kacheri", createdAt: submittedAt },
    ];
    const order: Status[] = ["INTAKE", "VERIFICATION", "DECISION"];
    const reached = r.status === "APPROVED" || r.status === "REJECTED" ? 2 : order.indexOf(r.status);

    if (reached >= 1) {
      events.push({
        applicationId: app.id, action: "FORWARDED", fromStatus: "INTAKE", toStatus: "VERIFICATION",
        actorId: va.id, note: "Documents complete. Forwarded for field verification.", createdAt: new Date(submittedAt.getTime() + 3 * DAY),
      });
    }
    if (reached >= 2) {
      events.push({
        applicationId: app.id, action: "FORWARDED", fromStatus: "VERIFICATION", toStatus: "DECISION",
        actorId: ri.id, note: "Site visited. Possession confirmed. Notices issued.", createdAt: new Date(submittedAt.getTime() + 9 * DAY),
      });
    }
    if (r.returned) {
      events.push({
        applicationId: app.id, action: "RETURNED", fromStatus: "DECISION", toStatus: "VERIFICATION",
        actorId: tahsildar.id, note: r.returned, createdAt: new Date(submittedAt.getTime() + 12 * DAY),
      });
    }
    if (r.status === "APPROVED" || r.status === "REJECTED") {
      events.push({
        applicationId: app.id, action: r.status, fromStatus: "DECISION", toStatus: r.status,
        actorId: tahsildar.id,
        note: r.status === "APPROVED" ? "Mutation approved. Record to be updated." : "Rejected: extent in documents does not match the RTC record.",
        createdAt: new Date(submittedAt.getTime() + 15 * DAY),
      });
    }
    for (const e of events) await prisma.historyEvent.create({ data: e });
  }

  console.log("Seeded 3 users and", rows.length, "applications");
  console.log("Login: va@demo.in / ri@demo.in / tahsildar@demo.in   password: demo1234");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());