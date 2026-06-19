export const STAGE_STYLES = {
  APPLICATION_RECEIVED: { bg: "var(--app-stage-received-bg, #f1f5f9)", color: "var(--app-stage-received-fg, #475569)" },
  INTERVIEW_SCHEDULED:  { bg: "var(--app-stage-interview-bg, #ebf8f1)", color: "var(--app-stage-interview-fg, #1f8a75)" },
  FINAL_INTERVIEW:      { bg: "var(--app-stage-final-bg, #faf5ff)",     color: "var(--app-stage-final-fg, #7e22ce)" },
  TEST_COMPLETED:       { bg: "var(--app-stage-test-bg, #eff6ff)",      color: "var(--app-stage-test-fg, #1d4ed8)" },
  OFFER_SENT:           { bg: "var(--app-stage-offer-bg, #fffbeb)",     color: "var(--app-stage-offer-fg, #b45309)" },
  HIRED:                { bg: "var(--app-stage-hired-bg, #f0fdf4)",     color: "var(--app-stage-hired-fg, #15803d)" },
  REJECTED:             { bg: "var(--app-stage-rejected-bg, #fef2f2)",  color: "var(--app-stage-rejected-fg, #b91c1c)" },
};

export const getStageStyle = (stage) =>
  STAGE_STYLES[stage] || STAGE_STYLES.APPLICATION_RECEIVED;