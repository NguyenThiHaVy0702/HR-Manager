export function getEmploymentTypeLabel(value, text) {
  const normalized = String(value || "").toLowerCase();
  const labels = text.common.employmentTypes;

  if (normalized === "full-time") return labels.fullTime;
  if (normalized === "part-time") return labels.partTime;
  if (normalized === "freelance") return labels.freelance;
  if (normalized === "internship") return labels.internship;
  if (normalized === "contract") return labels.contract;
  return value || "";
}

export function getWorkModelLabel(value, text) {
  const normalized = String(value || "").toLowerCase();
  const labels = text.common.workModels;

  if (normalized === "remote") return labels.remote;
  if (normalized === "hybrid") return labels.hybrid;
  if (normalized === "on-site" || normalized === "onsite" || normalized === "on site") {
    return labels.onSite;
  }
  return value || "";
}

export function getJobStatusLabel(value, jobsCopy) {
  const normalized = String(value || "").toUpperCase();

  if (normalized === "OPEN") return jobsCopy.openStatus;
  if (normalized === "DRAFT") return jobsCopy.draftStatus;
  if (normalized === "CLOSED") return jobsCopy.closedStatus;
  return value || "";
}

export function getInterviewTypeLabel(value, jobsCopy) {
  const labels = jobsCopy.interviewTypes;

  if (value === "Screening") return labels.screening;
  if (value === "Online Test") return labels.onlineTest;
  if (value === "HR Interview") return labels.hrInterview;
  if (value === "Final Interview") return labels.finalInterview;
  return value || "";
}

export function getApplicantStageLabel(value, jobsCopy) {
  const labels = jobsCopy.stages;

  if (value === "All") return labels.all;
  if (value === "APPLICATION_RECEIVED") return labels.received;
  if (value === "INTERVIEW_SCHEDULED") return labels.interview;
  if (value === "FINAL_INTERVIEW") return labels.final;
  if (value === "TEST_COMPLETED") return labels.test;
  if (value === "OFFER_SENT") return labels.offer;
  if (value === "HIRED") return labels.hired;
  if (value === "REJECTED") return labels.rejected;
  return value || "";
}
