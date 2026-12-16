import type { Business, Listing, Tender } from "@/lib/backend-resource-types";
import type {
  BusinessOrder,
  PaymentMethod,
} from "@/lib/seller-dashboard-types";

export type AdminDashboardStats = {
  totalBusinesses: number;
  totalListings: number;
  totalTenders: number;
  totalOrders: number;
  totalTransactions: number;
  totalTeamMembers: number;
};

export type PaymentStatus =
  | "PENDING"
  | "SUCCEEDED"
  | "CANCELLED"
  | "ERRORED"
  | "REFUND_PENDING"
  | "REFUNDED";

export type PaymentProvider = "CASH" | "LAWPAY" | "OFFLINE" | "PAYDUNYA";

export type PayoutStatus =
  | "NOT_APPLICABLE"
  | "PENDING"
  | "PROCESSING"
  | "SUCCEEDED"
  | "FAILED"
  | "ON_HOLD";

export type PaymentRecord = {
  id: string;
  orderId: string;
  payerUserId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  transactionReference: string | null;
  failureReason: string | null;
  provider: PaymentProvider;
  providerTransactionId: string | null;
  providerStatus: string | null;
  providerPaymentMethod: string | null;
  paymentUrl: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  recipientId: string | null;
  applicationFeeMinor: number;
  platformFeeMinor: number;
  payoutAmountMinor: number | null;
  /** Held shares: what is still owed (the share less partial refunds). */
  payoutDueMinor?: number;
  refundedPayoutMinor?: number;
  payoutStatus: PayoutStatus;
  payoutReference: string | null;
  payoutError: string | null;
  payoutAt: string | null;
  offlineReference?: string | null;
  payoutValidatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LedgerAccount =
  | "SALES"
  | "PROVIDER_FEES"
  | "PLATFORM_REVENUE"
  | "SUPPLIER_PAYABLE"
  | "SUPPLIER_PAID"
  | "SUPPLIER_RECEIVABLE"
  | "REFUNDS";

export type LedgerEntryType =
  | "SALE"
  | "PROVIDER_FEE"
  | "COMMISSION"
  | "SUPPLIER_PAYABLE"
  | "SUPPLIER_PAYOUT"
  | "REFUND"
  | "REFUND_COMMISSION_REVERSAL"
  | "REFUND_SUPPLIER_RECEIVABLE";

export type LedgerEntry = {
  id: string;
  paymentId: string;
  orderId: string | null;
  businessId: string | null;
  account: LedgerAccount;
  entryType: LedgerEntryType;
  amountMinor: number;
  currency: string;
  reference: string | null;
  description: string | null;
  createdAt: string;
};

export type LedgerSummary = {
  balances: Array<{
    account: LedgerAccount;
    currency: string;
    balanceMinor: number;
    entryCount: number;
  }>;
  payments: {
    total: number;
    succeeded: number;
    pending: number;
    failed: number;
    refunded: number;
    payoutsPending: number;
    payoutsFailed: number;
  };
};

export type PayoutAccountStatus = "ACTIVE" | "SUSPENDED";

export type PayoutAccount = {
  id: string;
  businessId: string;
  provider: PaymentProvider;
  recipientId: string;
  externalId: string;
  service: string;
  /** Masked by the API: only the last 4 digits. */
  destinationNumber: string;
  status: PayoutAccountStatus;
  lastProviderEventAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminPayment = PaymentRecord & {
  order: Omit<BusinessOrder, "business" | "items" | "statusHistory">;
  payer: {
    id: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phoneNumber: string | null;
  };
};

export type BusinessMemberRole = "OWNER" | "ADMIN" | "MEMBER";
export type BusinessMemberStatus =
  | "INVITED"
  | "ACTIVE"
  | "SUSPENDED"
  | "REMOVED";

export type UserStatus =
  | "PENDING_VERIFICATION"
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "DELETED";

// ─── Supplier quality ─────────────────────────────────────────────────────────

export type QualityThresholds = {
  maxNegativeFeedbackRate: number;
  minResponseRate: number;
  maxReturnRate: number;
  maxCancellationRate: number;
  maxStockOutRate: number;
  maxShippingDelayDays: number;
  minOnTimeShippingRate: number;
  minStockPerProduct: number;
  evaluationWindowDays: number;
  minSuccessfulOrders: number;
  minTrackingRate: number;
  maxResponseHours: number;
  maxCancellations: number;
  cancellationPeriodDays: number;
  stockOutLevelPercent: number;
};

export type QualityThresholdsResponse = {
  thresholds: QualityThresholds;
  updatedAt: string | null;
};

export type QualityKpiKey =
  | "negativeFeedback"
  | "responseRate"
  | "returnRate"
  | "cancellationRate"
  | "shippingDelay"
  | "minimumStock"
  | "successfulOrders"
  | "trackingUsage"
  | "responseTime"
  | "cancellationCount";

export type QualityCheckKey =
  | "prohibitedProductsEnforced"
  | "admissibleCategoriesDefined"
  | "productQualityVerified";

export type QualityKpi = {
  key: QualityKpiKey;
  value: number | null;
  unit: "percent" | "days" | "hours" | "count";
  threshold: number;
  direction: "max" | "min";
  /** null = not enough data to judge. */
  met: boolean | null;
  sampleSize: number;
  details: Record<string, number | null>;
};

export type QualityEvaluation = {
  prohibitedProductsEnforced: boolean;
  admissibleCategoriesDefined: boolean;
  productQualityVerified: boolean;
  notes: string | null;
  evaluatedByUserId: string | null;
  evaluatedAt: string | null;
  isCertified: boolean;
  certifiedByUserId: string | null;
  certifiedAt: string | null;
};

export type BusinessQuality = {
  businessId: string;
  businessName: string;
  windowDays: number;
  kpis: QualityKpi[];
  evaluation: QualityEvaluation;
  pendingReports: number;
  score: number;
  metCount: number;
  judgedCount: number;
  totalCount: number;
  computedAt: string;
};

export type QualityRankingRow = {
  rank: number;
  businessId: string;
  businessName: string;
  businessSlug: string | null;
  businessImage: string | null;
  businessStatus: string;
  score: number;
  metCount: number;
  judgedCount: number;
  totalCount: number;
  isCertified: boolean;
  certifiedAt: string | null;
  pendingReports: number;
};

/** A back-office account: platform staff, never a client or a seller. */
export type StaffRole = "ADMIN" | "MODERATOR" | "OPERATOR";

export type AdminAccount = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phoneNumber: string | null;
  profileImage: string | null;
  role: StaffRole;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminBusinessMemberUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phoneNumber: string | null;
  profileImage: string | null;
  countryCode: string | null;
  role: string;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
};

export type AdminBusinessMember = {
  id: string;
  businessId: string;
  userId: string;
  role: BusinessMemberRole;
  status: BusinessMemberStatus;
  createdAt: string;
  updatedAt: string;
  user: AdminBusinessMemberUser | null;
};

export type {
  Business as AdminBusiness,
  Listing as AdminListing,
  Tender as AdminTender,
};
