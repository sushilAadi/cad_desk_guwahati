export type LeadStatus =
  | "New"
  | "No Answer"
  | "Call Back"
  | "Join Later"
  | "Contacted"
  | "Counseling Scheduled"
  | "Enrolled"
  | "Completed"
  | "Lost"
  | "Wrong Number"

export type LeadChannel = "WhatsApp" | "Website" | "Walk-in" | "Phone"

export const LEAD_STATUSES: LeadStatus[] = [
  "New",
  "No Answer",
  "Call Back",
  "Join Later",
  "Contacted",
  "Counseling Scheduled",
  "Enrolled",
  "Completed",
  "Lost",
  "Wrong Number",
]

/** What the admin sees for each stored status value. */
export const STATUS_LABEL: Record<LeadStatus, string> = {
  New: "Pending",
  "No Answer": "No answer",
  "Call Back": "Call back later",
  "Join Later": "Contacted, joining later",
  Contacted: "Contacted",
  "Counseling Scheduled": "Counselling scheduled",
  Enrolled: "Enrolled",
  Completed: "Completed",
  Lost: "Not interested",
  "Wrong Number": "Wrong number",
}

export interface Lead {
  id: string
  name: string
  phone: string
  courseTitle: string | null
  category: string | null
  status: LeadStatus
  channel: LeadChannel
  callbackRequested: boolean
  createdAt: string
}

export interface CategoryCount {
  category: string
  count: number
}

export interface DailyCount {
  date: string
  leads: number
  callbacks: number
  [key: string]: string | number
}

export interface StatusCount {
  status: LeadStatus
  count: number
}

export interface DashboardStats {
  totalLeads30d: number
  todayLeads: number
  callbackRequests30d: number
  conversionRate: number
}

export interface AdminDashboardData {
  usingSampleData: boolean
  totalCourses: number
  coursesByCategory: CategoryCount[]
  leadsByCategory: CategoryCount[]
  leadsOverTime: DailyCount[]
  leadStatusBreakdown: StatusCount[]
  recentLeads: Lead[]
  stats: DashboardStats
}
