import { useEffect } from 'react';

/** Host: racconta alla stanza come va la partita, per la classifica della serata */
export function useReport(net, result) {
  const text = net?.isHost && net.report ? JSON.stringify(result) : null;
  const { report, isConnected } = net ?? {};
  useEffect(() => {
    if (text && isConnected) report(JSON.parse(text));
  }, [text, isConnected, report]);
}
