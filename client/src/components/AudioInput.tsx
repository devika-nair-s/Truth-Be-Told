import { Button } from "@/components/ui/button";
import { Mic, Square, Loader2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

interface AudioInputProps {
  onTranscription: (text: string) => void;
  isTranscribing?: boolean;
}

export function AudioInput({ onTranscription }: AudioInputProps) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Check browser support for Web Speech API
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn("Web Speech API not supported in this browser");
    }
  }, []);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast({
        title: "Not Supported",
        description: "Web Speech API is not supported in your browser. Please use Chrome, Edge, or Safari.",
        variant: "destructive",
      });
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      let transcribedText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        transcribedText += transcript;

        if (event.results[i].isFinal) {
          // Final result
        }
      }

      if (transcribedText.trim()) {
        onTranscription(transcribedText);
        toast({
          title: "Transcribed",
          description: "Audio has been transcribed and added to the claim field.",
        });
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      toast({
        title: "Recognition Error",
        description: `Error: ${event.error}. Please try again.`,
        variant: "destructive",
      });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  return (
    <div className="flex gap-2">
      {isListening ? (
        <Button
          type="button"
          onClick={stopListening}
          variant="destructive"
          size="sm"
          className="flex items-center gap-2"
          data-testid="button-stop-recording"
        >
          <Square className="h-4 w-4" />
          Stop Listening
        </Button>
      ) : (
        <Button
          type="button"
          onClick={startListening}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
          data-testid="button-start-recording"
        >
          <Mic className="h-4 w-4" />
          Record Audio
        </Button>
      )}
    </div>
  );
}
