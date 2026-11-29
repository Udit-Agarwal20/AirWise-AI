import type { AirErrorCode } from "./contract";

export const airErrors: Record<AirErrorCode, { status: number; message: string }> = {
  INVALID_CITY: { status: 400, message: "Choose a supported city." },
  PROVIDER_TIMEOUT: { status: 504, message: "The air-quality provider took too long to respond." },
  PROVIDER_RATE_LIMITED: { status: 429, message: "The air-quality provider is limiting requests. Try again later." },
  PROVIDER_UNAVAILABLE: { status: 503, message: "Air-quality information is temporarily unavailable. Your saved routine remains accessible." },
  INVALID_PROVIDER_RESPONSE: { status: 502, message: "The provider response could not be verified." },
  ENVIRONMENTAL_DATA_UNAVAILABLE: { status: 503, message: "The provider has no usable air-quality data for this city." },
};

export class AirQualityError extends Error {
  constructor(
    readonly code: AirErrorCode,
    readonly retryAfterSeconds?: number,
    readonly transient = false,
  ) {
    super(airErrors[code].message);
    this.name = "AirQualityError";
  }
}
