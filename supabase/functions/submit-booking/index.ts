import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface SelectedItemInput {
  productId: string;
  quantity: number;
}

interface BookingPayload {
  fullName: string;
  phone: string;
  email?: string;
  address: string;
  city?: string;
  state: string;
  startDate: string;
  endDate: string;
  eventDate?: string;
  eventDetails?: string;
  deliveryMethod: "delivery" | "self_pickup";
  notes?: string;
  items: SelectedItemInput[];
}

const ALLOWED_STATES = new Set(["Selangor", "Kuala Lumpur"]);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeMyPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("60")) return digits;
  if (digits.startsWith("0")) return "60" + digits.slice(1);
  return digits;
}

function generateBookingReference(): string {
  const now = new Date();
  const myTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const yy = String(myTime.getUTCFullYear()).slice(-2);
  const mm = String(myTime.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(myTime.getUTCDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const randomBytes = new Uint8Array(4);
  crypto.getRandomValues(randomBytes);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[randomBytes[i] % alphabet.length];
  }
  return `PD-${yy}${mm}${dd}-${suffix}`;
}

function calcRentalDays(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00Z`);
  const e = new Date(`${endDate}T00:00:00Z`);
  const diffDays = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  let body: BookingPayload;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  const fullName = String(body.fullName ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const email = body.email ? String(body.email).trim() : null;
  const address = String(body.address ?? "").trim();
  const city = String(body.city ?? "").trim();
  const state = String(body.state ?? "").trim();
  const startDate = String(body.startDate ?? "").trim();
  const endDate = String(body.endDate ?? "").trim();
  const eventDate = body.eventDate ? String(body.eventDate).trim() : null;
  const eventDetails = body.eventDetails ? String(body.eventDetails).trim() : null;
  const deliveryMethod = body.deliveryMethod;
  const notes = body.notes ? String(body.notes).trim() : null;
  const items = Array.isArray(body.items) ? body.items : [];

  if (fullName.length < 2 || fullName.length > 120) {
    return jsonResponse({ error: "Please enter a valid full name." }, 400);
  }
  const phoneNormalized = normalizeMyPhone(phone);
  if (phoneNormalized.length < 9 || phoneNormalized.length > 15) {
    return jsonResponse({ error: "Please enter a valid Malaysian phone number." }, 400);
  }
  if (email && !EMAIL_REGEX.test(email)) {
    return jsonResponse({ error: "Please enter a valid email address." }, 400);
  }
  if (!ALLOWED_STATES.has(state)) {
    return jsonResponse({ error: "Service is currently available in Selangor and Kuala Lumpur ONLY." }, 400);
  }
  if (deliveryMethod !== "delivery" && deliveryMethod !== "self_pickup") {
    return jsonResponse({ error: "Please select a valid delivery method." }, 400);
  }
  if (deliveryMethod === "delivery" && address.length < 5) {
    return jsonResponse({ error: "Please provide a delivery address in Selangor or Kuala Lumpur." }, 400);
  }
  if (!DATE_REGEX.test(startDate) || !DATE_REGEX.test(endDate)) {
    return jsonResponse({ error: "Please select valid rental start and end dates." }, 400);
  }
  if (endDate < startDate) {
    return jsonResponse({ error: "Return date cannot be earlier than the rental start date." }, 400);
  }
  const myToday = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (startDate < myToday) {
    return jsonResponse({ error: "Rental start date cannot be in the past." }, 400);
  }
  if (eventDate && !DATE_REGEX.test(eventDate)) {
    return jsonResponse({ error: "Please provide a valid event date." }, 400);
  }
  if (items.length === 0) {
    return jsonResponse({ error: "Please select at least one console, event package, or add-on." }, 400);
  }

  const itemQtyMap = new Map<string, number>();
  for (const item of items) {
    const productId = String(item?.productId ?? "").trim();
    const qty = Number(item?.quantity);
    if (!productId || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      return jsonResponse({ error: "Invalid product selection or quantity." }, 400);
    }
    itemQtyMap.set(productId, (itemQtyMap.get(productId) ?? 0) + qty);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const productIds = Array.from(itemQtyMap.keys());
  const { data: products, error: prodErr } = await supabase
    .from("products")
    .select("id, product_name, category, daily_price, event_price, is_active")
    .in("id", productIds)
    .eq("is_active", true);

  if (prodErr) {
    return jsonResponse({ error: "Unable to verify product catalogue." }, 500);
  }
  if (!products || products.length !== productIds.length) {
    return jsonResponse({ error: "One or more selected products are unavailable." }, 400);
  }

  const rentalDays = calcRentalDays(startDate, endDate);
  let hasPersonal = false;
  let hasEvent = false;
  let subtotal = 0;

  const computedItems = products.map((product) => {
    const quantity = itemQtyMap.get(product.id) ?? 1;
    let unitPrice = 0;
    let itemTotal = 0;

    if (product.category === "event") {
      hasEvent = true;
      unitPrice = Number(product.event_price);
      itemTotal = unitPrice * quantity;
    } else if (product.category === "addon") {
      unitPrice = Number(product.daily_price);
      itemTotal = unitPrice * quantity;
    } else {
      hasPersonal = true;
      unitPrice = Number(product.daily_price);
      itemTotal = unitPrice * quantity * rentalDays;
    }

    subtotal += itemTotal;
    return {
      product_id: product.id,
      product_name: product.product_name,
      category: product.category,
      quantity,
      unit_price: Number(unitPrice.toFixed(2)),
      item_total: Number(itemTotal.toFixed(2)),
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  const bookingType = hasPersonal && hasEvent ? "mixed" : hasEvent ? "event" : "personal";

  let customerId: string;
  const { data: existingCustomer, error: lookupErr } = await supabase
    .from("customers")
    .select("id")
    .eq("phone_normalized", phoneNormalized)
    .maybeSingle();

  if (lookupErr) {
    return jsonResponse({ error: "Unable to save customer record." }, 500);
  }

  if (existingCustomer) {
    customerId = existingCustomer.id;
    const updatePayload: Record<string, string | null> = { full_name: fullName, phone, state };
    if (address) updatePayload.address = address;
    if (city) updatePayload.city = city;
    if (email) updatePayload.email = email;
    await supabase.from("customers").update(updatePayload).eq("id", customerId);
  } else {
    const { data: newCustomer, error: insertCustErr } = await supabase
      .from("customers")
      .insert({
        full_name: fullName,
        phone,
        email,
        address: address || (deliveryMethod === "self_pickup" ? "Self-Pickup (Bandar Mahkota Cheras)" : ""),
        city,
        state,
      })
      .select("id")
      .single();

    if (insertCustErr || !newCustomer) {
      return jsonResponse({ error: "Unable to create customer profile." }, 500);
    }
    customerId = newCustomer.id;
  }

  let booking: { id: string; booking_reference: string } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = generateBookingReference();
    const { data: created, error: bookingErr } = await supabase
      .from("bookings")
      .insert({
        booking_reference: ref,
        customer_id: customerId,
        booking_type: bookingType,
        start_date: startDate,
        end_date: endDate,
        rental_days: rentalDays,
        event_date: eventDate,
        event_details: eventDetails,
        delivery_method: deliveryMethod,
        address: address || (deliveryMethod === "self_pickup" ? "Self-Pickup at Bandar Mahkota Cheras, Selangor" : ""),
        city,
        state,
        subtotal,
        delivery_fee: 0,
        discount: 0,
        total_amount: subtotal,
        booking_status: "Pending",
        payment_status: "Unpaid",
        notes,
      })
      .select("id, booking_reference")
      .single();

    if (!bookingErr && created) {
      booking = created;
      break;
    }
    if (bookingErr?.code !== "23505") {
      return jsonResponse({ error: "Unable to submit booking. Please try again." }, 500);
    }
  }

  if (!booking) {
    return jsonResponse({ error: "Failed to generate booking reference. Please try again." }, 500);
  }

  const { error: itemsErr } = await supabase.from("booking_items").insert(
    computedItems.map((ci) => ({
      booking_id: booking!.id,
      product_id: ci.product_id,
      product_name: ci.product_name,
      category: ci.category,
      quantity: ci.quantity,
      unit_price: ci.unit_price,
      item_total: ci.item_total,
    })),
  );

  if (itemsErr) {
    await supabase.from("bookings").delete().eq("id", booking.id);
    return jsonResponse({ error: "Unable to save selected products." }, 500);
  }

  await supabase.from("activity_logs").insert({
    user_id: null,
    user_email: email || phone,
    action: "booking_submitted",
    entity_type: "booking",
    entity_id: booking.id,
    description: `New ${bookingType} inquiry ${booking.booking_reference} by ${fullName} (RM${subtotal.toFixed(2)})`,
  });

  return jsonResponse({
    success: true,
    bookingReference: booking.booking_reference,
    bookingType,
    rentalDays,
    startDate,
    endDate,
    deliveryMethod,
    subtotal,
    totalAmount: subtotal,
    items: computedItems,
  }, 201);
});
