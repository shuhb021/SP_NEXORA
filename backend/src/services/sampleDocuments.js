// Seeded into every new user's account on signup, so the app has real
// content to explore even before a Gemini API key is configured.

const sampleDocuments = [
  {
    title: "Blue Shield — claim denial letter",
    type: "Insurance claim denial",
    status: "needs-review",
    deadline: "2026-10-15",
    pages: 3,
    extractedText:
      "Dear Policyholder,\n\nWe are writing regarding your recent claim submitted on August 1, 2026 for outpatient physical therapy services. After careful review, your claim has been denied.\n\nReason for denial: The submitted documentation does not establish medical necessity under your current plan. Appeal deadline: October 15, 2026. Appeals received after this date will not be considered.\n\nIf you disagree with this decision, you have the right to file an appeal. Your appeal must include a letter from your treating physician confirming medical necessity, along with any supporting clinical documentation.\n\nTo file an appeal, submit form APL-204 along with supporting documents to the address listed below, or through the online member portal.\n\nIf you have questions about this determination, please contact member services at the number listed on your insurance card.",
    claims: [
      {
        id: "claim-1",
        statement: "Your appeal deadline is October 15, 2026.",
        confidence: "high",
        sourceParagraph: 2,
        sourceLine: 3,
        sourceText: "Appeal deadline: October 15, 2026. Appeals received after this date will not be considered.",
      },
      {
        id: "claim-2",
        statement: "The claim was denied because the paperwork didn't prove the therapy was medically necessary.",
        confidence: "high",
        sourceParagraph: 2,
        sourceLine: 1,
        sourceText: "Reason for denial: The submitted documentation does not establish medical necessity under your current plan.",
      },
      {
        id: "claim-3",
        statement: "To appeal, you'll need a letter from your doctor confirming the treatment was medically necessary.",
        confidence: "medium",
        sourceParagraph: 3,
        sourceLine: 1,
        sourceText: "Your appeal must include a letter from your treating physician confirming medical necessity, along with any supporting clinical documentation.",
      },
    ],
    glossary: [
      { term: "medical necessity", definition: "A health plan's standard for whether a treatment is appropriate and required for your diagnosis." },
      { term: "appeal", definition: "A formal request asking the insurer to reverse its denial." },
      { term: "form APL-204", definition: "The specific appeal form this insurer requires." },
    ],
    consequences: {
      ifMissed: "If the appeal isn't received by October 15, 2026, the denial becomes final — you would need to pay out of pocket or seek other coverage.",
      ifActed: "Filing a complete appeal with a physician's letter before the deadline keeps the claim open for reconsideration.",
    },
    actionPlan: [
      { step: "Gather coverage documents", done: false, dueDate: "2026-10-15" },
      { step: "Request a physician letter confirming medical necessity", done: false, dueDate: "2026-10-15" },
      { step: "Complete appeal form APL-204", done: false, dueDate: "2026-10-15" },
      { step: "Submit appeal via member portal or mail", done: false, dueDate: "2026-10-15" },
    ],
  },
  {
    title: "Notice to quit — 145 Elm St",
    type: "Eviction notice",
    status: "in-progress",
    deadline: "2026-09-05",
    pages: 2,
    extractedText:
      "NOTICE TO QUIT\n\nTo: Current occupant(s) of 145 Elm St, Apt 3B\n\nYou are hereby notified that your tenancy is terminated effective September 5, 2026 due to non-payment of rent for the months of June and July 2026.\n\nYou must vacate the premises on or before September 5, 2026. If you fail to vacate, legal proceedings for possession may be initiated without further notice.\n\nYou may have the right to cure this default by paying the outstanding balance of $2,400 in full before the termination date. Contact the property manager to arrange payment.",
    claims: [
      {
        id: "claim-1",
        statement: "You must move out by September 5, 2026.",
        confidence: "high",
        sourceParagraph: 3,
        sourceLine: 1,
        sourceText: "You must vacate the premises on or before September 5, 2026.",
      },
      {
        id: "claim-2",
        statement: "You can avoid eviction by paying $2,400 in back rent before the deadline.",
        confidence: "high",
        sourceParagraph: 4,
        sourceLine: 1,
        sourceText: "You may have the right to cure this default by paying the outstanding balance of $2,400 in full before the termination date.",
      },
    ],
    glossary: [
      { term: "notice to quit", definition: "A landlord's formal notice ending your tenancy and demanding you leave by a stated date." },
      { term: "cure this default", definition: "Fixing the problem that caused the notice — here, paying the missed rent in full." },
    ],
    consequences: {
      ifMissed: "If you neither pay nor vacate by September 5, 2026, the landlord can file an eviction lawsuit without further warning.",
      ifActed: "Paying the full outstanding balance before the deadline cures the default and should stop the eviction.",
    },
    actionPlan: [
      { step: "Contact the property manager about payment", done: true, dueDate: "2026-09-05" },
      { step: "Arrange payment of $2,400 outstanding balance", done: false, dueDate: "2026-09-05" },
      { step: "Get written confirmation once paid", done: false, dueDate: "2026-09-05" },
    ],
  },
  {
    title: "SSA benefits adjustment notice",
    type: "Benefits letter",
    status: "resolved",
    deadline: "2026-09-01",
    pages: 1,
    extractedText:
      "Social Security Administration\n\nThis letter is to inform you that your monthly benefit amount will change starting September 2026 due to the annual cost-of-living adjustment.\n\nYour new monthly benefit will be $1,842, an increase from $1,790. No action is required on your part.",
    claims: [
      {
        id: "claim-1",
        statement: "Your monthly benefit will increase to $1,842 starting September 2026.",
        confidence: "high",
        sourceParagraph: 2,
        sourceLine: 1,
        sourceText: "Your new monthly benefit will be $1,842, an increase from $1,790.",
      },
    ],
    glossary: [
      { term: "cost-of-living adjustment", definition: "An annual increase applied to Social Security benefits to keep pace with inflation." },
    ],
    consequences: {
      ifMissed: "There is no deadline to miss — this letter is informational only.",
      ifActed: "No action is needed; the new amount will apply automatically.",
    },
    actionPlan: [{ step: "No action required — for your records only", done: true, dueDate: "2026-09-01" }],
  },
];

async function seedSampleDocuments(userId) {
  const Document = require("../models/Document");
  const docs = sampleDocuments.map((doc) => ({
    userId,
    title: doc.title,
    type: doc.type,
    status: doc.status,
    processingState: "ready",
    deadline: doc.deadline,
    pages: doc.pages,
    extractedText: doc.extractedText,
    claims: doc.claims,
    glossary: doc.glossary,
    consequences: doc.consequences,
    actionPlan: doc.actionPlan,
  }));
  await Document.insertMany(docs);
}

module.exports = { seedSampleDocuments };
