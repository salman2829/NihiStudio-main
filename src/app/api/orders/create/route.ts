import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { createShiprocketOrder } from '@/lib/shiprocket';
import { validateWooCoupon } from '@/lib/woocommerce-coupons';
import { verifySessionToken, findWooCustomerByEmail } from '@/lib/woocommerce-auth';
import { validateCartStock } from '@/lib/woocommerce';

export const dynamic = 'force-dynamic';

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
    const {
      customerName,
      customerEmail,
      items,
      shippingAddress,
      subtotal,
      discount = 0,
      couponCode,
      shippingCost,
      total,
      currency = 'INR',
      paymentMethod = 'Online Payment',
    } = body;

    if (!customerEmail || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Customer email and cart items are required to place an order.' },
        { status: 400 }
      );
    }

    // Re-verify live WooCommerce inventory before creating the order
    const stockCheck = await validateCartStock(items);
    if (!stockCheck.ok) {
      return NextResponse.json(
        { error: stockCheck.issues[0]?.reason || 'One or more items in your cart are sold out.', stockIssues: stockCheck.issues },
        { status: 409 }
      );
    }

    let verifiedCouponCode: string | undefined;
    let verifiedDiscount = Number(discount) || 0;
    if (couponCode && typeof couponCode === 'string') {
      const check = await validateWooCoupon({
        code: couponCode,
        items,
        currency: currency === 'USD' ? 'USD' : 'INR',
        userEmail: customerEmail,
      });
      if (check.valid && check.coupon) {
        verifiedCouponCode = check.coupon.code;
        verifiedDiscount = currency === 'USD' ? check.coupon.discountUSD : check.coupon.discountINR;
      }
    }

    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('nihi_session')?.value;
    const session = sessionCookie ? verifySessionToken(sessionCookie) : null;

    let resolvedCustomerId = 0;
    if (session && typeof session.id === 'number' && session.id > 0) {
      resolvedCustomerId = session.id;
    } else if (session?.id && /^\d+$/.test(String(session.id))) {
      resolvedCustomerId = parseInt(String(session.id), 10);
    } else {
      const matchedCustomer = await findWooCustomerByEmail(customerEmail);
      if (matchedCustomer && typeof matchedCustomer.id === 'number') {
        resolvedCustomerId = matchedCustomer.id;
      }
    }

    const fallbackOrderId = `NIHI-${Math.floor(100000 + Math.random() * 900000)}`;
    let finalOrderId = fallbackOrderId;
    let wooOrderId: number | null = null;
    let syncedToWooCommerce = false;

    // 1. Create order in WooCommerce REST API and capture real Order ID
    if (WOOCOMMERCE_API_URL && WOOCOMMERCE_CONSUMER_KEY && WOOCOMMERCE_CONSUMER_SECRET) {
      try {
        const wooLineItems = items.map((item: any) => {
          const itemMeta: Array<{ key: string; value: string }> = [];
          if (item.size) itemMeta.push({ key: 'Size', value: String(item.size) });
          if (item.engravingText) itemMeta.push({ key: 'Engraving Text', value: String(item.engravingText) });
          if (item.giftWrap) itemMeta.push({ key: 'Gift Wrap', value: 'Velvet Gift Box & Wax-Sealed Card' });

          return {
            product_id: parseInt(String(item.productId || '').replace(/\D/g, '') || '0', 10) || undefined,
            ...(item.variationId ? { variation_id: Number(item.variationId) } : {}),
            name: `${item.productName} (${item.variantName})`,
            quantity: item.quantity,
            subtotal: (currency === 'INR' ? item.priceINR : item.priceUSD).toString(),
            total: ((currency === 'INR' ? item.priceINR : item.priceUSD) * item.quantity).toString(),
            ...(itemMeta.length > 0 ? { meta_data: itemMeta } : {}),
          };
        });

        const countryCode =
          shippingAddress.country === 'United States' || shippingAddress.country === 'US' ? 'US' : 'IN';

        const wooRes = await fetch(`${WOOCOMMERCE_API_URL}/wp-json/wc/v3/orders`, {
          method: 'POST',
          headers: {
            Authorization: getAuthHeader(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            customer_id: resolvedCustomerId,
            payment_method: paymentMethod,
            payment_method_title:
              paymentMethod === 'cod'
                ? 'Cash on Delivery'
                : paymentMethod === 'stripe'
                ? 'Online Payment (USD Card)'
                : paymentMethod === 'paypal'
                ? 'PayPal Express'
                : 'Online Payment (UPI/Cards)',
            set_paid: paymentMethod !== 'cod',
            billing: {
              first_name: shippingAddress.firstName,
              last_name: shippingAddress.lastName,
              address_1: shippingAddress.address1,
              address_2: shippingAddress.address2 || '',
              city: shippingAddress.city,
              state: shippingAddress.state,
              postcode: shippingAddress.postcode,
              country: countryCode,
              email: customerEmail,
              phone: shippingAddress.phone,
            },
            shipping: {
              first_name: shippingAddress.firstName,
              last_name: shippingAddress.lastName,
              address_1: shippingAddress.address1,
              address_2: shippingAddress.address2 || '',
              city: shippingAddress.city,
              state: shippingAddress.state,
              postcode: shippingAddress.postcode,
              country: countryCode,
            },
            line_items: wooLineItems,
            ...(shippingCost && Number(shippingCost) > 0
              ? {
                  shipping_lines: [
                    {
                      method_id: 'flat_rate',
                      method_title: 'Express Insured Shipping',
                      total: String(shippingCost),
                    },
                  ],
                }
              : {}),
            ...(verifiedCouponCode
              ? { coupon_lines: [{ code: verifiedCouponCode.toLowerCase() }] }
              : {}),
            meta_data: [
              { key: '_nihi_storefront_ref', value: fallbackOrderId },
              ...(session?.email ? [{ key: '_nihi_account_email', value: String(session.email).toLowerCase() }] : []),
            ],
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (wooRes.ok) {
          const wooData = await wooRes.json();
          if (wooData && wooData.id) {
            wooOrderId = Number(wooData.id);
            finalOrderId = String(wooData.number || wooData.id);
            syncedToWooCommerce = true;
          }
        } else {
          console.warn('WooCommerce order sync HTTP status:', wooRes.status);
        }
      } catch (err: unknown) {
        console.warn('WooCommerce order sync notice:', err instanceof Error ? err.message : String(err));
      }
    }

    // 2. Automatically dispatch order to Shiprocket
    if (shippingAddress) {
      try {
        await createShiprocketOrder({
          orderId: finalOrderId,
          customerName: customerName || `${shippingAddress.firstName || ''} ${shippingAddress.lastName || ''}`.trim(),
          customerEmail: customerEmail.trim().toLowerCase(),
          customerPhone: shippingAddress.phone,
          shippingAddress,
          items,
          subtotal: subtotal || total,
          total,
          paymentMethod: paymentMethod === 'cod' ? 'COD' : 'Prepaid',
        });
      } catch (err: unknown) {
        console.error('[Shiprocket Order Dispatch Error]:', err instanceof Error ? err.message : String(err));
      }
    }

    // 3. Dispatch real Order Confirmation & Shipping Details Email
    const emailResult = await sendOrderConfirmationEmail({
      orderId: finalOrderId,
      customerEmail: customerEmail.trim().toLowerCase(),
      customerName:
        customerName || `${shippingAddress.firstName || ''} ${shippingAddress.lastName || ''}`.trim() || 'Valued Customer',
      items,
      shippingAddress,
      subtotal,
      discount: verifiedDiscount,
      couponCode: verifiedCouponCode,
      shippingCost,
      total,
      currency,
      paymentMethod,
    });

    return NextResponse.json({
      success: true,
      orderId: finalOrderId,
      wooOrderId,
      syncedToWooCommerce,
      emailDispatched: emailResult.success,
      message: 'Order placed successfully!',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to place order' },
      { status: 500 }
    );
  }
}
