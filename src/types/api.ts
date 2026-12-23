export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details: unknown | null;
  };
}

export interface NormalizedError {
  code: string;
  message: string;
  details: unknown | null;
  status?: number;
}

export type UserRole = "user" | "admin";
export type UserStatus = "active" | "suspended" | string;

export const VALID_CITIES = [
  "Addis Ababa",
  "Bahir Dar",
  "Hawassa",
  "Mekelle",
  "Dire Dawa",
  "Adama",
] as const;

export type EthiopianCity = (typeof VALID_CITIES)[number];

export interface User {
  id: number;
  phone: string;
  name: string | null;
  city: string | null;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

// 3.1 AUTH
export interface OtpRequestPayload {
  phone: string;
}

export interface OtpRequestResponse {
  message: string;
  expires_in_seconds: number;
  is_new_user: boolean;
}

export interface OtpVerifyPayload {
  phone: string;
  otp: string;
}

export interface OtpVerifyResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface UpdateMePayload {
  name?: string;
  city?: string;
}

// 3.2 PRODUCTS
export type ProductStatus =
  | "draft"
  | "active"
  | "closed"
  | "cancelled"
  | "drawn"
  | "delivered";

export type DrawRule = "random" | "weighted" | "skill";

export interface RandomGameConfig {
  total_spots: number;
  spot_price: number;
  max_spots_per_user: number;
  one_spot_per_user: boolean;
}

export interface WeightedGameConfig {
  ticket_price: number;
  max_tickets_per_user: number;
  min_tickets_to_enter: number;
}

export interface SkillGameConfig {
  question: string;
  answer?: string;
  max_attempts: number;
  entry_fee: number;
  max_entries_per_user: number;
}

export type GameConfig =
  | RandomGameConfig
  | WeightedGameConfig
  | SkillGameConfig;

export interface ProductListItem {
  id: number;
  title: string;
  category: string;
  retail_value: number;
  image_url: string | null;
  status: ProductStatus;
  city_scope: string | null;
  draw_rule: DrawRule;
  start_at: string;
  end_at: string;
  spots_total: number | null;
  spots_taken: number;
  spots_remaining: number | null;
  time_remaining_seconds: number;
  refunded_at?: string | null;
  refund_reason?: string | null;
}

export interface ProductEntrySummary {
  spot_id: number;
  spot_number: number;
  status: string;
}

export interface DrawSummary {
  draw_id: number;
  winner_user_id: number;
  algorithm: string;
  seed: string;
  drawn_at: string;
}

export interface ProductDetail extends ProductListItem {
  description: string | null;
  game_config: GameConfig;
  my_entries?: ProductEntrySummary[];
  draw: DrawSummary | null;
  refunded_at?: string | null;
  refund_reason?: string | null;
}

export interface ProductsQueryParams {
  status?: ProductStatus | "all";
  category?: string;
  city?: string;
  rule?: DrawRule;
  page?: number;
  page_size?: number;
}

export interface ProductsListResponse {
  items: ProductListItem[];
  page: number;
  page_size: number;
  total: number;
}

export interface CreateProductPayload {
  title: string;
  description?: string;
  category: string;
  retail_value: number;
  image_url?: string;
  city_scope?: string | null;
  start_at: string;
  end_at: string;
  draw_rule: DrawRule;
  game_config: GameConfig;
}

export interface UpdateProductPayload {
  title?: string;
  description?: string;
  image_url?: string | null;
  end_at?: string;
}

// 3.3 ENTRIES
export type EntryPaymentMethod = "chapa" | "wallet";

export type CreateEntryPayload =
  | { spot_numbers: number[]; payment_method?: EntryPaymentMethod }
  | { ticket_count: number; payment_method?: EntryPaymentMethod }
  | { answer: string; payment_method?: EntryPaymentMethod };

export interface CreatedEntryItem {
  spot_id: number;
  spot_number: number;
  status: string;
  payment_required: boolean;
}

export interface EntryPaymentInit {
  payment_id: number;
  amount: number;
  currency: string;
  provider: string;
  checkout_url: string | null;
  expires_at: string;
}

export interface CreateEntryResponse {
  entries: CreatedEntryItem[];
  payment: EntryPaymentInit | null;
  message: string;
  correct: boolean | null;
  attempts_remaining: number | null;
}

export interface MyProductEntry {
  spot_id: number;
  spot_number: number;
  status: string;
  purchased_at: string;
}

export interface MyProductEntriesResponse {
  entries: MyProductEntry[];
  total_tickets: number;
  total_paid: number;
}

// 3.4 PAYMENTS
export type PaymentStatus = "pending" | "success" | "failed" | "refunded";

export interface PaymentOut {
  payment_id: number;
  product_id: number;
  amount: number;
  currency: string;
  provider: string;
  status: PaymentStatus;
  checkout_url: string | null;
  provider_ref: string | null;
  created_at: string;
  confirmed_at: string | null;
}

export interface ChapaInitiateResponse {
  checkout_url: string;
  payment_id: number;
}

// 3.5 DRAW & VERIFY
export interface CloseProductResponse {
  product_id: number;
  status: ProductStatus;
}

export interface RedrawHistoryItem {
  previous_winner_user_id?: number;
  previous_winning_spot_id?: number;
  reason?: string;
  redrawn_at?: string;
  [key: string]: unknown;
}

export interface AuditSnapshot {
  redraw_history?: RedrawHistoryItem[];
  [key: string]: unknown;
}

export interface DrawOut {
  draw_id: number;
  product_id: number;
  winner_user_id: number;
  winning_spot_id: number;
  algorithm: string;
  seed: string;
  audit_snapshot: AuditSnapshot;
  drawn_at: string;
  claim_deadline?: string | null;
  claimed_at?: string | null;
  notified_at?: string | null;
}

export interface VerifyDrawResponse {
  verified: boolean;
  published_winner_user_id: number;
  recomputed_winner_user_id: number;
  algorithm: string;
  seed: string;
  message: string;
}

// 3.6 DELIVERY
export type DeliveryStatus = "pending" | "scheduled" | "delivered" | "failed";

export interface UpsertDeliveryPayload {
  status: DeliveryStatus;
  city?: string;
  address?: string;
  phone?: string;
  notes?: string;
}

export interface DeliveryOut {
  delivery_id: number;
  product_id: number;
  winner_user_id: number;
  status: DeliveryStatus;
  city: string | null;
  address: string | null;
  phone: string | null;
  notes: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

// 3.7 WINNER LOOP
export interface NotifyWinnerResponse {
  product_id: number;
  winner_user_id: number;
  notified_at: string;
  claim_deadline: string | null;
  already_notified: boolean;
  resent?: boolean;
  sms_sent: boolean;
  sms_provider?: string | null;
  sms_message_id?: string | null;
}

export interface ForceWinnerResponse {
  forced_winner: number;
  notify_result: NotifyWinnerResponse;
}

export interface SmsTestPayload {
  phone: string;
  message?: string;
}

export interface SmsTestResponse {
  provider: string;
  message_id: string | null;
  ok: boolean;
}

export interface ClaimWinResponse {
  product_id: number;
  claimed_at: string;
  message: string;
}

export interface RedrawResponse {
  product_id: number;
  winner_user_id: number;
  winning_spot_id: number;
  algorithm: string;
  seed: string;
  redraw_count: number;
  redrawn_at: string;
}

export type ClaimStatus = "unclaimed" | "claimed" | "expired";

export interface MyWinItem {
  product_id: number;
  product_title: string;
  product_status: ProductStatus;
  draw_id: number;
  winning_spot_id: number;
  drawn_at: string;
  claim_deadline: string;
  claimed_at: string | null;
  notified_at: string | null;
  claim_status: ClaimStatus;
  delivery_status: DeliveryStatus | null;
}

// 3.8 ME
export interface MyEntryItem {
  spot_id: number;
  spot_number: number;
  status: string;
  product_id: number;
  product_title: string;
  product_status: ProductStatus;
  draw_rule: DrawRule;
  product_end_at: string;
  purchased_at: string;
}

export interface AllMyEntriesResponse {
  entries: MyEntryItem[];
  total: number;
  total_paid_etb: string;
}

// 3.9 TAKEN SPOTS
export interface TakenSpotsResponse {
  product_id?: number;
  taken: number[];
  paid?: number[];
  reserved?: number[];
}

// 3.10 TESTIMONIALS
export interface Testimonial {
  id: number;
  product_id: number;
  winner_user_id: number;
  display_name: string;
  city: string | null;
  quote: string;
  photo_url: string | null;
  product_image_url: string | null;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateTestimonialPayload {
  product_id: number;
  winner_user_id: number;
  display_name: string;
  city?: string | null;
  quote: string;
  photo_url?: string | null;
  product_image_url?: string | null;
  is_published: boolean;
}

export interface UpdateTestimonialPayload {
  display_name?: string;
  city?: string | null;
  quote?: string;
  photo_url?: string | null;
  product_image_url?: string | null;
  is_published?: boolean;
}

// 3.11 WALLET & REFUNDS
export type WalletStatus = "active" | "frozen";
export type WalletTransactionType =
  | "refund"
  | "payment"
  | "manual_credit"
  | "manual_debit"
  | "reversal";

export interface WalletTransaction {
  id: number;
  amount: string | number;
  balance_after: string | number;
  type: WalletTransactionType;
  ref_type: string | null;
  ref_id: number | null;
  reason: string | null;
  created_by?: number | null;
  created_at: string;
}

export interface WalletResponse {
  balance: string | number;
  currency: string;
  status: WalletStatus;
  can_withdraw: boolean;
  frozen_reason?: string | null;
  transactions: WalletTransaction[];
}

export interface WalletTransactionsResponse {
  items: WalletTransaction[];
  total: number;
}

export interface MyRefundItem {
  refund_id: number;
  payment_id: number;
  amount: string | number;
  reason: string;
  product_id: number;
  created_at: string;
}

export interface CancelWithRefundResponse {
  product_id: number;
  status: ProductStatus;
  refunded_count: number;
  total_refunded: string | number;
  refunds: Array<{
    payment_id: number;
    user_id: number;
    amount: string | number;
  }>;
}

export interface AdminWalletListItem {
  user_id: number;
  phone: string | null;
  name: string | null;
  balance: string | number;
  status: WalletStatus;
  frozen_reason: string | null;
  frozen_at: string | null;
}

export interface AdminWalletsListResponse {
  items: AdminWalletListItem[];
  page: number;
  page_size: number;
  total: number;
}

export interface AdminWalletDetailResponse extends AdminWalletListItem {
  transactions: WalletTransaction[];
}

export interface AdminWalletAdjustResponse {
  transaction_id: number;
  new_balance: string | number;
}

export interface AdminFreezeWalletResponse {
  user_id: number;
  status: WalletStatus;
  frozen_at: string;
}

export interface AdminUnfreezeWalletResponse {
  user_id: number;
  status: WalletStatus;
}

export interface AdminRefundItem {
  refund_id: number;
  payment_id: number;
  user_id: number;
  product_id: number;
  amount: string | number;
  reason: string;
  refunded_by: number | null;
  created_at: string;
}

export interface AdminRefundsListResponse {
  items: AdminRefundItem[];
  page: number;
  page_size: number;
  total: number;
}

export interface WalletLiabilityResponse {
  total_balance: string | number;
  user_count_with_balance: number;
}

// 3.12 PUBLIC DISCOVERY, STATS, WINNERS & ACTIVITY
export interface PlatformStatsResponse {
  total_draws: number;
  total_prizes_value_etb: string;
  total_paid_entries: number;
  total_winners: number;
}

export interface RecentWinnerItem {
  product_title: string;
  retail_value: string;
  display_name: string;
  city: string | null;
  drawn_at: string;
}

export interface RecentWinnersResponse {
  winners: RecentWinnerItem[];
}

export interface ProductActivityItem {
  display_name: string;
  city: string | null;
  spot_number: number | null;
  entered_at: string;
}

export interface ProductActivityResponse {
  activity: ProductActivityItem[];
}

export interface SimilarProductsResponse {
  items: ProductListItem[];
}

export interface ProductSearchParams {
  q: string;
  category?: string;
  city?: string;
  status?: ProductStatus | "all";
  page?: number;
  page_size?: number;
}

// 3.13 PUBLIC VERIFY PORTAL
export interface VerifyRecentDrawItem {
  product_id: number;
  product_title: string;
  drawn_at: string;
  verified: boolean;
}

export interface VerifyRecentResponse {
  draws: VerifyRecentDrawItem[];
}

export interface VerifyPublicResponse {
  product_id: number;
  product_title: string;
  draw_id: number;
  winner_display_name: string;
  winner_city: string | null;
  algorithm: string;
  seed: string;
  audit_snapshot: AuditSnapshot & { rule?: DrawRule };
  drawn_at: string;
  verified: boolean;
}

export interface VerifyAlgorithmResponse {
  rule: DrawRule;
  explanation: string;
}

// 3.14 NOTIFICATIONS
export type NotificationType =
  | "product_drawn"
  | "winner_claimed"
  | "refund_received"
  | "delivery_scheduled"
  | "delivery_delivered"
  | "wallet_frozen"
  | "wallet_unfrozen";

export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  ref_type: string | null;
  ref_id: number | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationsListResponse {
  items: NotificationItem[];
  total: number;
}

export interface UnreadCountResponse {
  unread: number;
}

// 3.15 ADMIN DASHBOARD, USERS, AUDIT LOG, ANALYTICS
export interface AdminDashboardResponse {
  total_users: number;
  new_users_today: number;
  active_products: number;
  entries_today: number;
  revenue_today_etb: string;
  refunds_today_etb: string;
  frozen_wallets: number;
  pending_draws: number;
  pending_deliveries: number;
  unread_notifications: number;
}

export interface AdminUserListItem {
  id: number;
  phone: string;
  name: string | null;
  city: string | null;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  paid_entries: number;
  wins: number;
  wallet_balance: string;
  wallet_status: WalletStatus | null;
}

export interface AdminUsersListResponse {
  items: AdminUserListItem[];
  page: number;
  page_size: number;
  total: number;
}

export type AuditAction =
  | "freeze_wallet"
  | "unfreeze_wallet"
  | "credit_wallet"
  | "debit_wallet"
  | "cancel_refund"
  | "notify_winner"
  | "redraw"
  | "delivery_upsert"
  | "product_create"
  | "product_activate"
  | "product_close"
  | "product_draw"
  | "product_update"
  | "testimonial_create"
  | "testimonial_update"
  | "testimonial_delete";

export interface AuditLogItem {
  id: number;
  actor_id: number | null;
  actor_name: string | null;
  actor_phone: string | null;
  action: AuditAction | string;
  entity_type: string;
  entity_id: number | null;
  payload: Record<string, unknown> | null;
  created_at: string;
}

export interface AuditLogListResponse {
  items: AuditLogItem[];
  page: number;
  page_size: number;
  total: number;
}

export interface AnalyticsProductsItem {
  product_id: number;
  title: string;
  category: string;
  draw_rule: DrawRule;
  status: ProductStatus;
  retail_value: string;
  entries: number;
  unique_users: number;
  revenue_etb: string;
  sell_through_pct: number | null;
}

export interface AnalyticsProductsResponse {
  items: AnalyticsProductsItem[];
  date_from: string;
  date_to: string;
}

export interface AnalyticsRulesItem {
  draw_rule: DrawRule;
  product_count: number;
  entries: number;
  revenue_etb: string;
  avg_revenue_per_product_etb: string;
}

export interface AnalyticsRulesResponse {
  items: AnalyticsRulesItem[];
  date_from: string;
  date_to: string;
}

export interface AnalyticsCitiesItem {
  city: string;
  entries: number;
  unique_users: number;
  revenue_etb: string;
  wins: number;
}

export interface AnalyticsCitiesResponse {
  items: AnalyticsCitiesItem[];
  date_from: string;
  date_to: string;
}

export interface AnalyticsRevenueItem {
  date: string;
  gross_revenue_etb: string;
  refunds_etb: string;
  net_revenue_etb: string;
  payment_count: number;
}

export interface AnalyticsRevenueResponse {
  items: AnalyticsRevenueItem[];
  total_gross_etb: string;
  total_refunds_etb: string;
  total_net_etb: string;
  date_from: string;
  date_to: string;
}
