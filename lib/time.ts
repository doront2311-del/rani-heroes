/** Wall clock, in one place so components stay pure for the React compiler lint. */
export const now = (): number => Date.now();
