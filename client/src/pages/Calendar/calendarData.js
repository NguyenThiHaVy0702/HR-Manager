export const CALENDAR_STATS = [
  { id: 1, label: "Total All Schedules", value: 12, color: "#eaf7e4", iconColor: "#ffffff", iconBg: "#114e3f", active: true },
  { id: 2, label: "Talent Acquisition", value: 5, color: "#ffffff", iconColor: "#10b981", iconBg: "#f8fafc", active: false },
  { id: 3, label: "Employee Development", value: 4, color: "#ffffff", iconColor: "#10b981", iconBg: "#f8fafc", active: false },
  { id: 4, label: "Workplace Engagement", value: 3, color: "#ffffff", iconColor: "#10b981", iconBg: "#f8fafc", active: false },
];

export const AGENDA_FILTERS = [
  { id: "recruit", label: "Recruitment", checked: true, color: "#166534" },
  { id: "interview", label: "Interview Schedules", checked: true, color: "#166534" },
  { id: "onboarding", label: "Onboarding Session", checked: true, color: "#166534" },
  { id: "training", label: "Training Programs", checked: true, color: "#166534" },
  { id: "coaching", label: "Coaching Sessions", checked: true, color: "#166534" },
  { id: "performance", label: "Performance Review", checked: true, color: "#166534" },
  { id: "company", label: "Company Events", checked: true, color: "#166534" },
  { id: "policy", label: "Policies Deadlines", checked: true, color: "#166534" },
  { id: "leave", label: "Leave Schedules", checked: true, color: "#166534" },
];

export const CATEGORIES = [
  { id: "talent", label: "Talent Acquisition", color: "#dcfce7" },
  { id: "dev", label: "Employee Developm...", color: "#fef9c3" },
  { id: "work", label: "Workplace Engagem...", color: "#f3f4f6" },
];

export const MOCK_EVENTS = [
  {
    id: 1,
    title: "Onboarding Session – New Hires Batch 3",
    date: "2026-06-01",
    time: "10:00 AM",
    location: "Meeting Room A",
    category: "talent",
    type: "Onboarding Session",
    note: "Welcome orientation for new marketing hires.",
    pointColor: "#22c55e"
  },
  {
    id: 2,
    title: "Interview – Product Desig...",
    date: "2026-06-05",
    time: "09:00 AM",
    category: "dev",
    type: "Talent Acquisition",
    location: "HR Room 2B",
    note: "Final round interview with design candidates.",
    pointColor: "#22c55e"
  },
  {
    id: 3,
    title: "Quarterly Policy Review",
    date: "2026-06-05",
    time: "03:00 PM",
    category: "work",
    type: "Workplace Engagement",
    location: "Zoom Link",
    note: "Reviewing updated HR policies for Q3.",
    pointColor: "#6b7280"
  },
  {
    id: 4,
    title: "Team Communication Workshop",
    date: "2026-06-07",
    time: "02:00 PM",
    category: "dev",
    type: "Employee Development",
    location: "Main Hall",
    note: "Soft skills training for the engineering team.",
    pointColor: "#166534"
  },
  {
    id: 5,
    title: "Performance Review Check-in – Marketing Team",
    date: "2026-06-13",
    time: "01:00 PM",
    category: "dev",
    type: "Employee Development",
    location: "Manager Office",
    note: "Bi-annual review for marketing staff.",
    pointColor: "#166534"
  },
  {
    id: 6,
    title: "Recruitment Planning – Q3 Targets",
    date: "2026-06-15",
    time: "11:00 AM",
    category: "talent",
    type: "Talent Acquisition",
    location: "Board Room",
    note: "Strategy session for upcoming hiring needs.",
    pointColor: "#22c55e"
  },
  {
    id: 7,
    title: "Remote Work Compliance Briefing",
    date: "2026-06-18",
    time: "03:30 PM",
    category: "work",
    type: "Workplace Engagement",
    location: "Virtual",
    note: "Legal updates on remote work regulations.",
    pointColor: "#9ca3af"
  },
  {
    id: 8,
    title: "New Recruit Introduction",
    date: "2026-06-21",
    time: "09:00 AM",
    category: "talent",
    type: "Talent Acquisition",
    location: "HR Room 2B",
    note: "Prepare welcome kits and ID cards.",
    pointColor: "#22c55e"
  },
  {
    id: 9,
    title: "Personal Growth Session – Leadership Track",
    date: "2026-06-21",
    time: "02:00 PM",
    category: "dev",
    type: "Employee Development",
    location: "Zoom Link",
    note: "Attendees must complete pre-session workbook.",
    pointColor: "#166534"
  },
  {
    id: 10,
    title: "Upskilling Program: Advanced Excel",
    date: "2026-06-23",
    time: "03:30 PM",
    category: "dev",
    type: "Employee Development",
    location: "Lab room",
    note: "Advanced formulas and data analysis.",
    pointColor: "#166534"
  },
  {
    id: 11,
    title: "Final Interview – Sales Manager",
    date: "2026-06-27",
    time: "10:00 AM",
    category: "talent",
    type: "Talent Acquisition",
    location: "Meeting Room C",
    note: "Interview with VP of Sales.",
    pointColor: "#22c55e"
  },
  {
    id: 12,
    title: "Internal Team-Building Event",
    date: "2026-06-29",
    time: "08:00 AM",
    category: "work",
    type: "Workplace Engagement",
    location: "City Park",
    note: "Annual sports day for all departments.",
    pointColor: "#9ca3af"
  }
];
