import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return NextResponse.json({ error: "Stripe is not configured" }, { status: 500 });
    }

    const origin = req.headers.get("origin") || "https://ultrasoundlabel.com";
    const body = await req.json().catch(() => ({}));
    const planName = body.planName || "UltraSound Label Pro Studio";
    const amountCents = Math.max(100, Number(body.amountCents) || 2900);
    const interval = body.interval === "year" ? "year" : "month";

    const params = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][product_data][name]": planName,
      "line_items[0][price_data][product_data][description]":
        "Unlimited AI music generation, commercial licensing, stem separation, and lossless WAV exports.",
      "line_items[0][price_data][unit_amount]": String(amountCents),
      "line_items[0][price_data][recurring][interval]": interval,
      "line_items[0][quantity]": "1",
      allow_promotion_codes: "true",
      success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?checkout=canceled`,
    });

    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { error: data?.error?.message || "Stripe checkout failed" },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: data.url });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Checkout error" },
      { status: 500 }
    );
  }
}
