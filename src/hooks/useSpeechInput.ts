"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechResultLike = { isFinal: boolean; 0: { transcript: string } };
type SpeechEventLike = { resultIndex: number; results: ArrayLike<SpeechResultLike> };
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export function useSpeechInput(onTranscript: (transcript: string) => void, onError: (message: string) => void) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (!recognition) return;
    recognition.onend = null;
    recognition.onerror = null;
    recognition.onresult = null;
    recognition.stop();
  }, []);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    setListening(false);
    if (!recognition) return;
    try {
      recognition.stop();
    } catch {
      onError("Could not stop voice input. Please try again.");
    }
  }, [onError]);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return;
    }

    const speechWindow = window as SpeechWindow;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onError("Voice input is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    onError("");
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = navigator.language || "en-US";
    recognition.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length - event.resultIndex }, (_, offset) => {
        const result = event.results[event.resultIndex + offset];
        return result.isFinal ? result[0].transcript.trim() : "";
      }).filter(Boolean).join(" ");
      if (transcript) onTranscript(transcript);
    };
    recognition.onerror = () => {
      recognitionRef.current = null;
      setListening(false);
      onError("Could not hear you. Check microphone permission and try again.");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
    };
    recognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setListening(false);
      onError("Could not start voice input. Please try again.");
    }
  }, [listening, onError, onTranscript, stop]);

  return { listening, toggle, stop };
}
