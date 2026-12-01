/** Shortlet options shared by the host form, the stay page and the app (same words everywhere). */
export const AMENITY_GROUPS: [string, string[]][] = [
  ["Essentials", ["Wi-Fi", "Air conditioning", "Electricity backup", "Water supply", "Clean towels", "Bed linen", "Toiletries"]],
  ["Entertainment", ["Smart TV", "Netflix (host's account)", "Cable TV", "Gaming console"]],
  ["Kitchen", ["Refrigerator", "Microwave", "Cooker", "Kitchen utensils", "Coffee machine"]],
  ["Facilities", ["Swimming pool", "Balcony", "Gym", "Parking", "Elevator", "Workspace"]],
  ["Security", ["Gated premises", "Security personnel", "CCTV (outdoor / shared areas only)", "Secure access", "Fire safety equipment"]],
];
export const CHECKIN_METHODS: Record<string, string> = {
  meet_greet: "Host meets you", key_handover: "Key handover", lockbox: "Self check-in (lockbox)", smart_lock: "Self check-in (smart lock)", reception: "Building reception", caretaker: "Caretaker lets you in",
};
export const POLICIES: [string, string, string][] = [
  ["flexible", "Flexible", "Full refund until 24 hours before check-in; after that, all but the first night."],
  ["moderate", "Moderate", "Full refund until 5 days before; 50% until 24 hours before; then no refund of the stay."],
  ["strict", "Strict", "Full refund within 48 hours of booking (if 14+ days away); 50% until 7 days before; then none."],
  ["non_refundable", "Non-refundable", "No refund of the stay. Cleaning fee and deposit come back if cancelled before check-in."],
];
export const STAY_STATUS: Record<string, [string, string]> = {
  pending_host: ["Waiting for host", "bg-amber-50 text-amber-700"],
  awaiting_payment: ["Awaiting payment", "bg-amber-50 text-amber-700"],
  confirmed: ["Confirmed", "bg-emerald-50 text-emerald-700"],
  completed: ["Completed", "bg-slate-100 text-slate-600"],
  cancelled: ["Cancelled", "bg-red-50 text-red-700"],
  declined: ["Declined", "bg-red-50 text-red-700"],
  expired: ["Expired", "bg-slate-100 text-slate-500"],
};
export const ISSUES: [string, string][] = [
  ["no_access", "Can't get into the property"], ["not_as_listed", "Not as described"], ["cleanliness", "Cleanliness"], ["no_power_water", "No electricity or water"],
  ["internet", "Internet not working"], ["host_unresponsive", "Host not responding"], ["safety", "Safety concern"], ["damage", "Something is damaged"], ["noise", "Noise"], ["other", "Something else"],
];
