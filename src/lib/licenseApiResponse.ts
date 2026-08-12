import { NextResponse } from 'next/server';
import { LicenseAccessError } from './licenseAccessStore.ts';

export function createLicenseAccessResponse(error: unknown) {
  if (error instanceof LicenseAccessError) {
    return NextResponse.json(
      {
        error: error.code,
        feature: error.feature,
        message: error.message,
      },
      { status: error.status },
    );
  }

  return null;
}
