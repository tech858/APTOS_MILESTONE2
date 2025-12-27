import { useState } from "react";
import { IoIosDoneAll } from "react-icons/io";

interface CopyToClipboardButtonProps {
  text: string;
  label?: string;
}

const CopyToClipboardButton: React.FC<CopyToClipboardButtonProps> = ({ text, label }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      setCopied(false);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="p-1 text-white/70 hover:text-white transition-colors flex flex-col items-center justify-center"
      title="Copy to clipboard"
    >
      {label ? label : (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )}
      {copied && <IoIosDoneAll className="text-6xl " />
}
    </button>
  );
};

export default CopyToClipboardButton;