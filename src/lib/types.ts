export interface Member {
  member_id: number;
  full_name: string;
  phone: string | null;
  address: string | null;
  join_date: string | null;
  booking_count?: number;
  game_count?: number;
  total_spent?: number;
}

export interface SnookerTable {
  table_id: number;
  table_no: number;
  table_type: string;
  hourly_rate: number;
  status: string;
}

export interface StaffMember {
  staff_id: number;
  full_name: string;
  role: string | null;
  phone: string | null;
  salary: number;
  games_hosted?: number;
}

export interface CafeItem {
  item_id: number;
  item_name: string;
  category: string | null;
  price: number;
  stock: number;
}

export interface GameOrderItem {
  order_id: number;
  game_id: number;
  item_id: number;
  item_name: string;
  category: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  order_time: string;
}

export interface ActiveGameSummary {
  game_id: number;
  member_id: number;
  member_name: string;
  table_id: number;
  table_no: number;
  table_type: string;
  hourly_rate: number;
  staff_id: number | null;
  staff_name: string | null;
  start_time: string;
  end_time: string | null;
  orders_total: number;
  orders_count: number;
  orders?: GameOrderItem[];
}

export interface FloorTableCard extends SnookerTable {
  active_game: ActiveGameSummary | null;
  next_booking: BookingRow | null;
}

export interface BookingRow {
  booking_id: number;
  member_id: number;
  member_name: string;
  member_phone: string | null;
  table_id: number;
  table_no: number;
  table_type: string;
  table_status: string;
  hourly_rate: number;
  booking_date: string;
  start_time: string;
  end_time: string;
}

export interface PaymentRow {
  payment_id: number;
  game_id: number;
  amount: number;
  method: string;
  payment_date: string;
  member_name: string | null;
  table_no: number | null;
  table_type: string | null;
  staff_name: string | null;
  start_time: string | null;
  end_time: string | null;
}

export interface GameHistoryRow {
  game_id: number;
  member_id: number | null;
  member_name: string | null;
  table_id: number | null;
  table_no: number | null;
  table_type: string | null;
  hourly_rate: number;
  staff_id: number | null;
  staff_name: string | null;
  start_time: string;
  end_time: string | null;
  orders_total: number;
  payment_id: number | null;
  payment_amount: number | null;
  payment_method: string | null;
  payment_date: string | null;
}

export interface DashboardPayload {
  summary: {
    active_tables: number;
    available_tables: number;
    total_tables: number;
    today_revenue: number;
    all_time_revenue: number;
    upcoming_bookings: number;
    low_stock_items: number;
  };
  tables: FloorTableCard[];
  recent_payments: PaymentRow[];
  upcoming_bookings_list: BookingRow[];
}

export interface MemberDetailPayload {
  member: Member;
  bookings: BookingRow[];
  games: GameHistoryRow[];
  total_spent: number;
}

export interface BillBreakdown {
  game_id: number;
  member_name: string;
  table_no: number;
  table_type: string;
  hourly_rate: number;
  staff_name: string | null;
  start_time: string;
  end_time: string;
  elapsed_minutes: number;
  elapsed_hours: number;
  table_charge: number;
  orders: GameOrderItem[];
  orders_total: number;
  grand_total: number;
}
