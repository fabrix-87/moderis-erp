/** Returns the requested translation, the default translation, or null. */
export function resolveTranslation<T extends { languageId: number }>(
  translations: readonly T[],
  languageId: number,
  defaultLanguageId: number,
): T | null {
  return (
    translations.find((translation) => translation.languageId === languageId) ??
    translations.find((translation) => translation.languageId === defaultLanguageId) ??
    null
  );
}