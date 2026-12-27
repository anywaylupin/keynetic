/** A problem that whoever asked can fix, like a selector that matches nothing. Its message goes back to them as it is. */
export class StudioError extends Error {}

/** What went wrong and what to do about it. The browser's own messages only name what happened inside it. */
export function inWords(e: Error) {
  if (e instanceof StudioError) return e.message;

  const [, code, url] = /net::ERR_(\w+) at (\S+)/.exec(e.message) ?? [];

  if (/^(NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|ADDRESS_UNREACHABLE)$/.test(code))
    return `There is no way to ${url} from this computer. Check the address, and whether the computer is online.`;
  if (/^(CONNECTION_\w+|EMPTY_RESPONSE|UNSAFE_PORT)$/.test(code))
    return `Nothing answers at ${url}. If it's a project on this computer, start it first, then try again.`;
  // Its log has colours for a terminal and nothing that helps.
  return `Failed: ${e.message.split('\nCall log:')[0]}`;
}
