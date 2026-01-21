import { useEffect, useRef, useState } from "react";

// Simple Lua syntax highlighter for the textarea
const CodeEditor = ({ value, onChange, language = "lua" }) => {
  const textareaRef = useRef(null);
  const lineNumbersRef = useRef(null);
  const [lineCount, setLineCount] = useState(1);

  useEffect(() => {
    const lines = value.split("\n").length;
    setLineCount(lines);
  }, [value]);

  const handleScroll = () => {
    if (lineNumbersRef.current && textareaRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e) => {
    // Handle Tab key for indentation
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const newValue = value.substring(0, start) + "\t" + value.substring(end);
      onChange(newValue);
      
      // Set cursor position after the tab
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 1;
      }, 0);
    }

    // Save shortcut (Ctrl/Cmd + S is handled by parent)
  };

  return (
    <div className="editor-container flex h-full bg-[#1e1e1e]">
      {/* Line numbers */}
      <div
        ref={lineNumbersRef}
        className="flex-shrink-0 w-12 bg-[#1e1e1e] border-r border-[#333] overflow-hidden select-none"
      >
        <div className="py-4 pr-2 text-right font-mono text-sm text-[#858585]">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i + 1} className="leading-6 px-2">
              {i + 1}
            </div>
          ))}
        </div>
      </div>

      {/* Editor area */}
      <div className="flex-1 relative overflow-hidden">
        <textarea
          ref={textareaRef}
          data-testid="code-editor"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          className="absolute inset-0 w-full h-full p-4 bg-transparent text-[#d4d4d4] font-mono text-sm leading-6 resize-none outline-none caret-white"
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            tabSize: 2,
          }}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
        />
      </div>
    </div>
  );
};

export default CodeEditor;
