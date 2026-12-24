import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      error: 'Direct registration without verification is disabled. Please create your account using Email OTP verification.',
      useOtp: true,
    },
    { status: 410 }
  );
}
