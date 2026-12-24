import { NextResponse } from 'next/server';
import { trackShiprocketOrder } from '@/lib/shiprocket';

interface WooMeta {
  key?: string;
  value?: unknown;
}

interface WooLineItem {
  id: number;
  name: string;
  quantity: number;
  subtotal?: string;
  total?: string;
}

interface WooOrderRaw {
  id: number;
  number?: string | number;
  status: string;
  date_created: string;
  currency?: string;
  discount_total?: string;
  shipping_total?: string;
  total?: string;
  payment_method_title?: string;
  billing?: { email?: string; city?: string; state?: string; postcode?: string; country?: string };
  shipping?: { city?: string; state?: string; postcode?: string; country?: string };
  line_items?: WooLineItem[];
  meta_data?: WooMeta[];
}

const WOOCOMMERCE_API_URL = (
  process.env.WOOCOMMERCE_API_URL ||
  process.env.NEXT_PUBLIC_WOOCOMMERCE_API_URL ||
  ''
).replace(/\/+$/, '');
const WOOCOMMERCE_CONSUMER_KEY = process.env.WOOCOMMERCE_CONSUMER_KEY || '';
const WOOCOMMERCE_CONSUMER_SECRET = process.env.WOOCOMMERCE_CONSUMER_SECRET || '';

function getAuthHeader() {
  return 'Basic ' + Buffer.from(`${WOOCOMMERCE_CONSUMER_KEY}:${WOOCOMMERCE_CONSUMER_SECRET}`).toString('base64');
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawOrderId = String(body.orderId || '').trim().replace(/^#/, '');
    const email = String(body.email || '').trim().toLowerCase();

    if (!rawOrderId || !email || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Please enter both your Order ID and the email address used at checkout.' },
        { status: 400 }
      );
    }

    if (!WOOCOMMERCE_API_URL || !WOOCOMMERCE_CONSUMER_KEY || !WOOCOMMERCE_CONSUMER_SECRET) {
      return NextResponse.json(
        { error: 'Order tracking service is temporarily unavailable. Please email care@nihistudio.com.' },
        { status: 503 }
      );
    }

    const numericId = /^\d+$/.test(rawOrderId) ? rawOrderId : '';
    let matchedOrder: WooOrderRaw | null = null;

    if (numericId) {
      const res = await fetch(`${WOOCOMMERCE_API_URL}/wp-json/wc/v3/orders/${encodeURIComponent(numericId)}`, {
        headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const candidate = (await res.json()) as WooOrderRaw;
        const billingEmail = String(candidate?.billing?.email || '').trim().toLowerCase();
        if (billingEmail === email) {
          matchedOrder = candidate;
        }
      }
    } else {
      const res = await fetch(
        `${WOOCOMMERCE_API_URL}/wp-json/wc/v3/orders?search=${encodeURIComponent(email)}&per_page=20`,
        {
          headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        const list = (await res.json()) as unknown;
        if (Array.isArray(list)) {
          matchedOrder = (list as WooOrderRaw[]).find((ord) => {
            const billingEmail = String(ord?.billing?.email || '').trim().toLowerCase();
            const orderNum = String(ord?.number || ord?.id || '');
            const refMeta = (ord?.meta_data || []).find(
              (m) => String(m.value || '').toUpperCase() === rawOrderId.toUpperCase()
            );
            return billingEmail === email && (orderNum === rawOrderId || Boolean(refMeta));
          }) || null;
        }
      }
    }

    if (!matchedOrder) {
      return NextResponse.json(
        { error: 'We could not find an order matching that Order ID and email address.' },
        { status: 404 }
      );
    }

    let shipmentTracking: { status?: string; awb?: string; courier?: string; etd?: string } | null = null;
    try {
      const srRes = await trackShiprocketOrder(String(matchedOrder.id), 'order');
      const trackingData = srRes?.success ? srRes.trackingData : null;
      const trackInfo =
        trackingData?.tracking_data?.shipment_track?.[0] ||
        trackingData?.[0]?.tracking_data?.shipment_track?.[0];
      if (trackInfo) {
        shipmentTracking = {
          status: trackInfo.current_status || undefined,
          awb: trackInfo.awb_code || undefined,
          courier: trackInfo.courier_name || undefined,
          etd: trackInfo.edd || undefined,
        };
      }
    } catch {
      // Shiprocket lookup is optional fallback
    }

    return NextResponse.json({
      success: true,
      order: {
        id: matchedOrder.id,
        number: String(matchedOrder.number || matchedOrder.id),
        status: matchedOrder.status,
        dateCreated: matchedOrder.date_created,
        currency: matchedOrder.currency || 'INR',
        subtotal: (matchedOrder.line_items || []).reduce(
          (sum, li) => sum + (parseFloat(li.subtotal || '0') || 0),
          0
        ),
        discountTotal: parseFloat(matchedOrder.discount_total || '0') || 0,
        shippingTotal: parseFloat(matchedOrder.shipping_total || '0') || 0,
        total: parseFloat(matchedOrder.total || '0') || 0,
        paymentMethodTitle: matchedOrder.payment_method_title || 'Online Payment',
        items: (matchedOrder.line_items || []).map((li) => ({
          id: li.id,
          name: li.name,
          quantity: li.quantity,
          total: parseFloat(li.total || '0') || 0,
        })),
        destination: {
          city: matchedOrder.shipping?.city || matchedOrder.billing?.city || '',
          state: matchedOrder.shipping?.state || matchedOrder.billing?.state || '',
          postcode: matchedOrder.shipping?.postcode || matchedOrder.billing?.postcode || '',
          country: matchedOrder.shipping?.country || matchedOrder.billing?.country || 'IN',
        },
        shipmentTracking,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to look up order right now.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
