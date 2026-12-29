// `any` matches the types of the clsx package: `unknown` would reject values typed as interfaces.
// oxlint-disable-next-line typescript/no-explicit-any
type ClassDictionary = Record<string, any>;

export type ClassValue = ClassValue[] | ClassDictionary | string | number | bigint | null | boolean | undefined;

const toClass = (value: ClassValue): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return value ? `${value}` : '';
  if (value == null || typeof value !== 'object') return '';

  const parts = Array.isArray(value) ? value.map(toClass) : Object.keys(value).filter(key => value[key]);
  return parts.filter(Boolean).join(' ');
};

export function clsx(...inputs: ClassValue[]): string {
  return toClass(inputs);
}
