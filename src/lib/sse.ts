// SERVER-SENT EVENTS (SSE) O'QUVCHISI — streaming javoblar uchun.
// Tarmoqdan matn bo'laklarda keladi, bo'lak qator o'rtasida uzilishi mumkin —
// shuning uchun to'liq qatorlar yig'ilguncha kutamiz. Har bir "data: {...}" — bitta hodisa.

export function createSSEParser(onData: (json: unknown) => void) {
  let buffer = '';
  let dataLines: string[] = [];

  const flushEvent = () => {
    if (dataLines.length === 0) return;
    const payload = dataLines.join('\n');
    dataLines = [];
    if (payload === '[DONE]') return;
    try {
      onData(JSON.parse(payload));
    } catch {
      // buzuq hodisa — tashlab ketamiz
    }
  };

  return {
    push(chunk: string) {
      buffer += chunk;
      let idx: number;
      while ((idx = buffer.search(/\r?\n/)) >= 0) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + (buffer[idx] === '\r' ? 2 : 1));
        if (line === '') flushEvent(); // bo'sh qator — hodisa tugadi
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
        // "event:", "id:", ":" izohlar — e'tiborsiz
      }
    },
    end() {
      if (buffer.startsWith('data:')) dataLines.push(buffer.slice(5).trimStart());
      buffer = '';
      flushEvent();
    },
  };
}
