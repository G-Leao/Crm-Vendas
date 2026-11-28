export interface User { id: string; name: string; email: string }
export interface Customer { id: string; name: string; phone: string; email?: string | null; source?: string | null; notes?: string | null; nextContact?: string | null; createdAt: string }
export interface Dashboard {
  customers: number; attendances: number; salesCount: number; revenue: number; avgTicket: number; conversionRate: number;
  openOpportunities: number; openOpportunitiesValue: number;
  opportunitiesByStatus: { status: string; count: number; value: number }[];
  monthly: { month: string; revenue: number; sales: number; attendances: number }[];
  upcomingEvents: { id: string; title: string; startsAt: string; customer?: { id: string; name: string } | null }[];
  customersNeedingFollowUp: { id: string; name: string; phone: string; nextContact: string }[];
}
export interface Attendance {
  id: string; customerId: string; occurredAt: string; interestIn?: string | null; description: string; notes?: string | null;
  interestLevel?: number | null; purchaseProbability?: number | null; result?: string | null; needsFollowUp: boolean; status: string;
  customer: { id: string; name: string };
}
export interface Opportunity {
  id: string; customerId: string; product: string; estimatedValue: string | number; expectedDate?: string | null;
  priority: string; status: string; notes?: string | null; customer: { id: string; name: string };
}
export interface Sale { id: string; total: string | number; soldAt: string; paymentMethod?: string | null; notes?: string | null; status: string; customer: { id: string; name: string }; items: { id: string; name: string; quantity: number; unitPrice: string | number }[] }
export interface CalEvent { id: string; type: string; title: string; description?: string | null; startsAt: string; done: boolean; customerId?: string | null; customer?: { id: string; name: string } | null }
