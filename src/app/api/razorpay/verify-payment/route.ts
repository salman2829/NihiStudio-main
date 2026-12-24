import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyRazorpaySignature } from '@/lib/razorpay';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { createShiprocketOrder } from '@/lib/shiprocket';
import { validateWooCoupon } from '@/lib/woocommerce-coupons';
import { verifySessionToken, findWooCustomerByEmail } from '@/lib/woocommerce-auth';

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
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderDetails,
    } = body;

    // 1. Verify Razorpay cryptographic payment signature
    if (razorpay_signature) {
      const isValid = verifyRazorpaySignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      });

      if (!isValid) {
        return NextResponse.json(
          { error: 'Razorpay payment signature verification failed.' },
          { status: 400 }
        );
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
    } else if (orderDetails?.customerEmail) {
      const matchedCustomer = await findWooCustomerByEmail(orderDetails.customerEmail);
      if (matchedCustomer && typeof matchedCustomer.id === 'number') {
        resolvedCustomerId = matchedCustomer.id;
      }
    }

    const fallbackOrderId = `NIHI-${Math.floor(100000 + Math.random() * 900000)}`;
    let finalOrderId = fallbackOrderId;
    let wooOrderId: number | null = null;
    let syncedToWooCommerce = false;

    let verifiedCouponCode: string | undefined;
    let verifiedDiscount = Number(orderDetails?.discount) || 0;
    if (orderDetails?.couponCode && typeof orderDetails.couponCode === 'string') {
      const check = await validateWooCoupon({
        code: orderDetails.couponCode,
        items: orderDetails.items || [],
        currency: 'INR',
        userEmail: orderDetails.customerEmail,
      });
      if (check.valid && check.coupon) {
        verifiedCouponCode = check.coupon.code;
        verifiedDiscount = check.coupon.discountINR;
      }
    }

    // 2. Sync to WooCommerce and capture real Order ID
    if (WOOCOMMERCE_API_URL && WOOCOMMERCE_CONSUMER_KEY && WOOCOMMERCE_CONSUMER_SECRET && orderDetails) {
      try {
        const wooLineItems = (orderDetails.items || []).map((item: any) => {
          const itemMeta: Array<{ key: string; value: string }> = [];
          if (item.size) itemMeta.push({ key: 'Size', value: String(item.size) });
          if (item.engravingText) itemMeta.push({ key: 'Engraving Text', value: String(item.engravingText) });
          if (item.giftWrap) itemMeta.push({ key: 'Gift Wrap', value: 'Velvet Gift Box & Wax-Sealed Card' });

          return {
            product_id: parseInt(String(item.productId || '').replace(/\D/g, '') || '0', 10) || undefined,
            ...(item.variationId ? { variation_id: Number(item.variationId) } : {}),
            name: `${item.productName} (${item.variantName})`,
            quantity: item.quantity,
            subtotal: item.priceINR.toString(),
            total: (item.priceINR * item.quantity).toString(),
            ...(itemMeta.length > 0 ? { meta_data: itemMeta } : {}),
          };
        });

        const wooRes = await fetch(`${WOOCOMMERCE_API_URL}/wp-json/wc/v3/orders`, {
          method: 'POST',
          headers: {
            Authorization: getAuthHeader(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            customer_id: resolvedCustomerId,
            payment_method: 'razorpay',
            payment_method_title: `Razorpay Online Payment (Txn ID: ${razorpay_payment_id || 'N/A'})`,
            set_paid: true,
            transaction_id: razorpay_payment_id,
            billing: {
              first_name: orderDetails.shippingAddress?.firstName,
              last_name: orderDetails.shippingAddress?.lastName,
              address_1: orderDetails.shippingAddress?.address1,
              address_2: orderDetails.shippingAddress?.address2 || '',
              city: orderDetails.shippingAddress?.city,
              state: orderDetails.shippingAddress?.state,
              postcode: orderDetails.shippingAddress?.postcode,
              country: 'IN',
              email: orderDetails.customerEmail,
              phone: orderDetails.shippingAddress?.phone,
            },
            shipping: {
              first_name: orderDetails.shippingAddress?.firstName,
              last_name: orderDetails.shippingAddress?.lastName,
              address_1: orderDetails.shippingAddress?.address1,
              address_2: orderDetails.shippingAddress?.address2 || '',
              city: orderDetails.shippingAddress?.city,
              state: orderDetails.shippingAddress?.state,
              postcode: orderDetails.shippingAddress?.postcode,
              country: 'IN',
            },
            line_items: wooLineItems,
            ...(orderDetails.shippingCost && Number(orderDetails.shippingCost) > 0
              ? {
                  shipping_lines: [
                    {
                      method_id: 'flat_rate',
                      method_title: 'Express Insured Shipping',
                      total: String(orderDetails.shippingCost),
                    },
                  ],
                }
              : {}),
            ...(verifiedCouponCode
              ? { coupon_lines: [{ code: verifiedCouponCode.toLowerCase() }] }
              : {}),
            meta_data: [
              { key: '_nihi_storefront_ref', value: fallbackOrderId },
              { key: '_razorpay_order_id', value: String(razorpay_order_id || '') },
              { key: '_razorpay_payment_id', value: String(razorpay_payment_id || '') },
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
        console.warn('WooCommerce order sync note:', err instanceof Error ? err.message : String(err));
      }
    }

    // 3. Automatically Create Order in Shiprocket for Dispatch
    if (orderDetails && orderDetails.shippingAddress) {
      try {
        await createShiprocketOrder({
          orderId: finalOrderId,
          customerName:
            orderDetails.customerName ||
            `${orderDetails.shippingAddress.firstName || ''} ${orderDetails.shippingAddress.lastName || ''}`.trim(),
          customerEmail: orderDetails.customerEmail,
          customerPhone: orderDetails.shippingAddress.phone,
          shippingAddress: orderDetails.shippingAddress,
          items: orderDetails.items || [],
          subtotal: orderDetails.subtotal,
          total: orderDetails.total,
          paymentMethod: 'Prepaid',
        });
      } catch (err: unknown) {
        console.error('[Shiprocket Order Dispatch Error]:', err instanceof Error ? err.message : String(err));
      }
    }

    // 4. Dispatch confirmation and shipping details email
    if (orderDetails && orderDetails.customerEmail) {
      await sendOrderConfirmationEmail({
        orderId: finalOrderId,
        customerEmail: orderDetails.customerEmail,
        customerName: orderDetails.customerName,
        items: orderDetails.items,
        shippingAddress: orderDetails.shippingAddress,
        subtotal: orderDetails.subtotal,
        discount: verifiedDiscount,
        couponCode: verifiedCouponCode,
        shippingCost: orderDetails.shippingCost,
        total: orderDetails.total,
        currency: 'INR',
        paymentMethod: `Razorpay UPI / Cards (Txn: ${razorpay_payment_id || 'Success'})`,
      }).catch((err) => console.error('Order email error:', err));
    }

    return NextResponse.json({
      success: true,
      orderId: finalOrderId,
      wooOrderId,
      syncedToWooCommerce,
      paymentId: razorpay_payment_id,
      message: 'Payment verified and order placed successfully!',
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Payment verification failed' },
      { status: 500 }
    );
  }
}
