export const ENTITY_SEQUENCE_TYPES = [
  "CUSTOMER",
  "SUPPLIER",
  "LEAD",
  "MANUFACTURER",
] as const;

export type EntitySequenceType = (typeof ENTITY_SEQUENCE_TYPES)[number];

export const ENTITY_SEQUENCE_DEFAULT_PADDING = 4;
export const ENTITY_SEQUENCE_MIN_PADDING = 1;
export const ENTITY_SEQUENCE_MAX_PADDING = 10;

export const ENTITY_SEQUENCE_MAX_PREFIX_LENGTH = 8;
export const ENTITY_SEQUENCE_PREFIX_PATTERN = /^[A-Z0-9]+$/;

export const ENTITY_SEQUENCE_SEPARATOR = "-";

type EntitySequenceConfig = {
  prefix: string;
  padding: number;
};

export const ENTITY_SEQUENCE_DEFAULTS = {
  CUSTOMER: {
    prefix: "CLI",
    padding: ENTITY_SEQUENCE_DEFAULT_PADDING,
  },
  SUPPLIER: {
    prefix: "SUP",
    padding: ENTITY_SEQUENCE_DEFAULT_PADDING,
  },
  LEAD: {
    prefix: "LEAD",
    padding: ENTITY_SEQUENCE_DEFAULT_PADDING,
  },
  MANUFACTURER: {
    prefix: "MFR",
    padding: ENTITY_SEQUENCE_DEFAULT_PADDING,
  },
} as const satisfies Record<EntitySequenceType, EntitySequenceConfig>;
