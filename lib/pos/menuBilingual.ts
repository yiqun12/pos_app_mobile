const BILINGUAL_SEPARATOR = /\s+\/\s+/;

export type BilingualParts = {
  english: string;
  chinese: string;
};

export function hasBilingualSeparator(value: string): boolean {
  return BILINGUAL_SEPARATOR.test(value.trim());
}

export function splitBilingualText(value: string): BilingualParts {
  const trimmed = value.trim();
  if (!trimmed) {
    return { english: "", chinese: "" };
  }

  const [english, chinese] = trimmed.split(BILINGUAL_SEPARATOR, 2);
  return {
    english: english?.trim() || "",
    chinese: chinese?.trim() || "",
  };
}

export function buildDisplayName(rawName: string, nameCN?: string): string {
  const english = rawName.trim();
  const chinese = nameCN?.trim() || "";
  if (!english) return chinese;
  if (!chinese) return english;
  return `${english} / ${chinese}`;
}

export function findBilingualSource(
  ...candidates: Array<string | undefined>
): string | null {
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed && hasBilingualSeparator(trimmed)) {
      return trimmed;
    }
  }
  return null;
}

export type SplitBilingualResult = {
  rawName: string;
  nameCN: string;
  changed: boolean;
  source: string | null;
};

export function splitBilingualFields(input: {
  rawName: string;
  nameCN: string;
  quickInput?: string;
  overwrite?: boolean;
}): SplitBilingualResult {
  const source = findBilingualSource(
    input.quickInput,
    input.rawName,
    input.nameCN
  );

  if (!source) {
    return {
      rawName: input.rawName,
      nameCN: input.nameCN,
      changed: false,
      source: null,
    };
  }

  const { english, chinese } = splitBilingualText(source);
  const nextRawName =
    english || (input.overwrite ? "" : input.rawName.trim());
  const nextNameCN =
    chinese || (input.overwrite ? "" : input.nameCN.trim());

  const changed =
    nextRawName !== input.rawName.trim() || nextNameCN !== input.nameCN.trim();

  return {
    rawName: nextRawName,
    nameCN: nextNameCN,
    changed,
    source,
  };
}

/** @deprecated Use splitBilingualFields instead */
export function autoFillChineseName(rawName: string, currentChineseName: string) {
  const current = currentChineseName.trim();
  if (current) return current;
  const split = splitBilingualText(rawName);
  return split.chinese || "";
}

/** @deprecated Use splitBilingualFields instead */
export function autoFillEnglishName(
  currentEnglishName: string,
  sourceName: string
) {
  const current = currentEnglishName.trim();
  if (current) return current;
  const split = splitBilingualText(sourceName);
  return split.english || "";
}

/** Prefer Chinese when the app language is zh; otherwise fall back to the stored name. */
export function localizedMenuLabel(
  language: string,
  name: string,
  nameCN?: string
): string {
  const isZh = language.toLowerCase().startsWith("zh");
  const english = name.trim();
  const chinese = nameCN?.trim() || splitBilingualText(english).chinese;

  if (isZh) {
    return chinese || english;
  }
  return english || chinese;
}
