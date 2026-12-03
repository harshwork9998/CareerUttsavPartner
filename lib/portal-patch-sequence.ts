/** Ignore PATCH responses that finished after a newer save in the same tab. */
export function shouldApplyPatchResult(
  highestAppliedSeq: number,
  resultSeq: number
): boolean {
  return resultSeq > highestAppliedSeq;
}