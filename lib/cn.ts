export function cn(...inputs: Array<string | false | null | undefined>): string {
  let result = "";
  for (let i = 0; i < inputs.length; i++) {
    const value = inputs[i];
    if (value) {
      result = result ? `${result} ${value}` : value;
    }
  }
  return result;
}
