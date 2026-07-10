import { Bot } from "lucide-react";

export function Header() {
  return (
    <header className="panel__header">
      <Bot size={22} />

      <div>
        <h1>BTK AI Assistant</h1>

        <p>Video AI Summary</p>
      </div>
    </header>
  );
}