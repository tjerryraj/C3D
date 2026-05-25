import { useState, useCallback } from 'react';
import type { AppState, C3Message, C3ParsedResponse, C3StreamingState } from '../types';
import { streamC3Message, parseC3Response, getCannedC3Response } from '../services/c3ClaudeService';

export interface UseC3StreamResult {
  streamingState: C3StreamingState | null;
  isLoading: boolean;
  sendWithStream: (
    text: string,
    state: AppState,
    conversationHistory: C3Message[],
    onCommit: (parsed: C3ParsedResponse, msgId: string) => void,
  ) => void;
}

export function useC3Stream(): UseC3StreamResult {
  const [streamingState, setStreamingState] = useState<C3StreamingState | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const sendWithStream = useCallback((
    text: string,
    state: AppState,
    conversationHistory: C3Message[],
    onCommit: (parsed: C3ParsedResponse, msgId: string) => void,
  ) => {
    const msgId = `c3_${Date.now()}`;
    setStreamingState({ messageId: msgId, partialContent: '', isStreaming: true });
    setIsLoading(true);

    streamC3Message(
      text,
      state,
      conversationHistory,
      (delta) => {
        setStreamingState(prev =>
          prev ? { ...prev, partialContent: prev.partialContent + delta } : null
        );
      },
      (fullText) => {
        const parsed = parseC3Response(fullText);
        setStreamingState(null);
        setIsLoading(false);
        onCommit(parsed, msgId);
      },
      (err) => {
        setStreamingState(null);
        setIsLoading(false);

        if (err.message === 'NO_API_KEY') {
          // Fallback to canned response
          const content = getCannedC3Response(text, state.vessels.length);
          onCommit({ displayContent: content }, msgId);
        } else {
          onCommit(
            { displayContent: `Connection error: ${err.message}\n\nCheck the browser console (F12) for details.` },
            msgId,
          );
        }
      },
    );
  }, []);

  return { streamingState, isLoading, sendWithStream };
}
