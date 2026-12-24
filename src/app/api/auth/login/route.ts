import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      error: 'Direct passwordless login is disabled for security. Please sign in using Email OTP verification.',
      useOtp: true,
    },
    { status: 410 }
  );
}
