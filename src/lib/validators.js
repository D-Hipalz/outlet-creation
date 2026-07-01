export const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const isValidPhone = (value) => /^\d{10}$/.test(value);

export const isValidGst = (value) =>
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value);

export const isValidPan = (value) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value);

export const isValidTan = (value) => /^[A-Z]{4}[0-9]{5}[A-Z]$/.test(value);

export const isValidCustomLink = (value) => /^[a-zA-Z0-9-]+$/.test(value);

export const isValidTerminalMappingId = (value) => /^[a-zA-Z0-9_-]+$/.test(value);
